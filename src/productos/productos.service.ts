import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { paginate } from '../common/dto/pagination.dto';
import { slugify } from '../common/utils/slugify';
import {
  CreateProductoDto,
  ListProductosDto,
  UpdateProductoDto,
} from './dto/producto.dto';

/** Includes del listado (sin disponibilidades, que solo van en el detalle). */
const LIST_INCLUDE = {
  categoria: true,
  calendario: { orderBy: { mes: 'asc' } },
  propiedades: { orderBy: { orden: 'asc' } },
  usos_gastronomicos: { include: { uso: true } },
} satisfies Prisma.ProductoInclude;

/** Includes del detalle: agrega productores y sus disponibilidades. */
const DETAIL_INCLUDE = {
  ...LIST_INCLUDE,
  contactos: {
    where: { deleted_at: null, contacto: { deleted_at: null } },
    include: {
      contacto: { include: { ubicacion: true } },
      disponibilidades: { orderBy: { orden: 'asc' } },
    },
  },
} satisfies Prisma.ProductoInclude;

@Injectable()
export class ProductosService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListProductosDto) {
    const where: Prisma.ProductoWhereInput = {
      deleted_at: null,
      ...(query.categoriaId && { categoria_id: query.categoriaId }),
      ...(query.search && {
        OR: [
          { nombre: { contains: query.search, mode: 'insensitive' } },
          {
            nombre_cientifico: { contains: query.search, mode: 'insensitive' },
          },
        ],
      }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.producto.findMany({
        where,
        include: LIST_INCLUDE,
        orderBy: { nombre: 'asc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.producto.count({ where }),
    ]);

    return paginate(data, total, query);
  }

  /** Busca por id numérico o por slug. */
  async findOne(idOrSlug: string) {
    const esNumero = /^\d+$/.test(idOrSlug);
    const producto = await this.prisma.producto.findFirst({
      where: {
        deleted_at: null,
        ...(esNumero ? { id: BigInt(idOrSlug) } : { slug: idOrSlug }),
      },
      include: DETAIL_INCLUDE,
    });

    if (!producto) {
      throw new NotFoundException('Producto no encontrado.');
    }
    return producto;
  }

  async create(dto: CreateProductoDto) {
    const categoriaId = dto.categoria
      ? await this.resolveCategoria(dto.categoria)
      : null;
    const usoIds = dto.usosGastronomicos?.length
      ? await this.resolveUsos(dto.usosGastronomicos)
      : [];
    const slug = await this.uniqueSlug(dto.nombre);

    const producto = await this.prisma.producto.create({
      data: {
        slug,
        nombre: dto.nombre.trim(),
        nombre_cientifico: dto.nombreCientifico?.trim() || null,
        categoria_id: categoriaId,
        descripcion: dto.descripcion ?? null,
        descripcion_esencia: dto.esencia ?? null,
        imagen_url: dto.imagenUrl ?? null,
        temporada_resumen: dto.temporadaResumen ?? null,
        mensaje_temporada: dto.mensajeTemporada ?? null,
        propiedades: {
          create: (dto.propiedades ?? []).map((texto, orden) => ({
            texto,
            orden,
          })),
        },
        calendario: {
          create: (dto.calendario ?? []).map(({ mes, estado }) => ({
            mes,
            estado,
          })),
        },
        usos_gastronomicos: {
          create: usoIds.map((usoId) => ({ uso_id: usoId })),
        },
      },
      include: DETAIL_INCLUDE,
    });

    return producto;
  }

  async update(id: string, dto: UpdateProductoDto) {
    const existente = await this.findOne(id);

    const categoriaId =
      dto.categoria !== undefined
        ? dto.categoria
          ? await this.resolveCategoria(dto.categoria)
          : null
        : undefined;
    const usoIds =
      dto.usosGastronomicos !== undefined
        ? await this.resolveUsos(dto.usosGastronomicos)
        : undefined;

    await this.prisma.$transaction(
      async (tx) => {
        await tx.producto.update({
          where: { id: existente.id },
          data: {
            ...(dto.nombre !== undefined && { nombre: dto.nombre.trim() }),
            ...(dto.nombreCientifico !== undefined && {
              nombre_cientifico: dto.nombreCientifico?.trim() || null,
            }),
            ...(categoriaId !== undefined && { categoria_id: categoriaId }),
            ...(dto.descripcion !== undefined && {
              descripcion: dto.descripcion,
            }),
            ...(dto.esencia !== undefined && {
              descripcion_esencia: dto.esencia,
            }),
            ...(dto.imagenUrl !== undefined && { imagen_url: dto.imagenUrl }),
            ...(dto.temporadaResumen !== undefined && {
              temporada_resumen: dto.temporadaResumen,
            }),
            ...(dto.mensajeTemporada !== undefined && {
              mensaje_temporada: dto.mensajeTemporada,
            }),
          },
        });

        // Colecciones anidadas: estrategia replace (borrar y recrear).
        if (dto.propiedades !== undefined) {
          await tx.productoPropiedad.deleteMany({
            where: { producto_id: existente.id },
          });
          await tx.productoPropiedad.createMany({
            data: dto.propiedades.map((texto, orden) => ({
              producto_id: existente.id,
              texto,
              orden,
            })),
          });
        }

        if (dto.calendario !== undefined) {
          await tx.productoCalendario.deleteMany({
            where: { producto_id: existente.id },
          });
          await tx.productoCalendario.createMany({
            data: dto.calendario.map(({ mes, estado }) => ({
              producto_id: existente.id,
              mes,
              estado,
            })),
          });
        }

        if (usoIds !== undefined) {
          await tx.productoUsoGastronomico.deleteMany({
            where: { producto_id: existente.id },
          });
          await tx.productoUsoGastronomico.createMany({
            data: usoIds.map((usoId) => ({
              producto_id: existente.id,
              uso_id: usoId,
            })),
            skipDuplicates: true,
          });
        }
      },
      { maxWait: 10_000, timeout: 20_000 },
    );

    return this.findOne(String(existente.id));
  }

  /** Soft delete (el schema conserva la fila con `deleted_at`). */
  async remove(id: string) {
    const existente = await this.findOne(id);
    await this.prisma.producto.update({
      where: { id: existente.id },
      data: { deleted_at: new Date() },
    });
    return { deleted: true };
  }

  /** Match-or-create de categoría por nombre. */
  private async resolveCategoria(nombre: string): Promise<number> {
    const limpio = nombre.trim();
    const existente = await this.prisma.categoriaProducto.findFirst({
      where: { nombre: { equals: limpio, mode: 'insensitive' } },
    });
    if (existente) return existente.id;
    const creada = await this.prisma.categoriaProducto.create({
      data: { nombre: limpio },
    });
    return creada.id;
  }

  /** Match-or-create de usos gastronómicos por nombre → ids. */
  private async resolveUsos(usos: string[]): Promise<number[]> {
    const ids: number[] = [];
    for (const nombre of usos) {
      const limpio = nombre.trim();
      if (!limpio) continue;
      const uso =
        (await this.prisma.usoGastronomico.findFirst({
          where: { nombre: { equals: limpio, mode: 'insensitive' } },
        })) ??
        (await this.prisma.usoGastronomico.create({
          data: { nombre: limpio },
        }));
      ids.push(uso.id);
    }
    return ids;
  }

  /** Slug único: agrega sufijo numérico si ya existe. */
  private async uniqueSlug(nombre: string): Promise<string> {
    const base = slugify(nombre) || 'producto';
    let slug = base;
    for (let i = 2; ; i++) {
      const clash = await this.prisma.producto.findUnique({
        where: { slug },
        select: { id: true },
      });
      if (!clash) return slug;
      slug = `${base}-${i}`;
    }
  }
}
