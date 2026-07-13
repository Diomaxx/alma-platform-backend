import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { paginate } from '../common/dto/pagination.dto';
import {
  CreateRecetaDto,
  IngredienteSeccionDto,
  ListRecetasDto,
  PreparacionSeccionDto,
  UpdateRecetaDto,
} from './dto/receta.dto';

const INCLUDE = {
  autores: { orderBy: { orden: 'asc' } },
  secciones: {
    orderBy: { orden: 'asc' },
    include: {
      ingredientes: { orderBy: { orden: 'asc' } },
      pasos: { orderBy: { orden: 'asc' } },
    },
  },
  insumos: {
    include: { producto: { select: { id: true, nombre: true, slug: true } } },
  },
} satisfies Prisma.RecetaInclude;

/** Sección unificada lista para persistir. */
type SeccionPlan = {
  nombre: string | null;
  ingredientes: string[];
  pasos: string[];
};

/**
 * Une las secciones de ingredientes y de preparación de la UI en la lista
 * única de `receta_secciones` (compartidas por nombre de sección; las
 * secciones sin nombre de ambos lados se fusionan en una sola `null`).
 */
function planSecciones(
  ingredientes: IngredienteSeccionDto[] = [],
  preparacion: PreparacionSeccionDto[] = [],
): SeccionPlan[] {
  const orden: SeccionPlan[] = [];
  const porNombre = new Map<string, SeccionPlan>();

  const clave = (nombre?: string | null) => nombre?.trim() || '';

  const obtener = (nombre?: string | null): SeccionPlan => {
    const key = clave(nombre);
    let plan = porNombre.get(key);
    if (!plan) {
      plan = { nombre: nombre?.trim() || null, ingredientes: [], pasos: [] };
      porNombre.set(key, plan);
      orden.push(plan);
    }
    return plan;
  };

  for (const seccion of ingredientes) {
    obtener(seccion.seccion).ingredientes.push(...seccion.items);
  }
  for (const seccion of preparacion) {
    obtener(seccion.seccion).pasos.push(...seccion.pasos);
  }

  return orden;
}

@Injectable()
export class RecetasService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListRecetasDto) {
    const where: Prisma.RecetaWhereInput = {
      deleted_at: null,
      ...(query.categoria && { categoria: query.categoria }),
      ...(query.search && {
        nombre: { contains: query.search, mode: 'insensitive' },
      }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.receta.findMany({
        where,
        include: INCLUDE,
        orderBy: { id: 'asc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.receta.count({ where }),
    ]);

    return paginate(data, total, query);
  }

  async findOne(id: string) {
    if (!/^\d+$/.test(id)) {
      throw new NotFoundException('Receta no encontrada.');
    }
    const receta = await this.prisma.receta.findFirst({
      where: { id: BigInt(id), deleted_at: null },
      include: INCLUDE,
    });
    if (!receta) {
      throw new NotFoundException('Receta no encontrada.');
    }
    return receta;
  }

  async create(dto: CreateRecetaDto) {
    const secciones = planSecciones(dto.ingredientes, dto.preparacion);
    const insumoIds = await this.detectarInsumos(secciones);

    const receta = await this.prisma.receta.create({
      data: {
        nombre: dto.nombre.trim(),
        categoria: dto.categoria,
        contexto: dto.contexto ?? null,
        imagen_url: dto.imagen ?? null,
        autores: dto.autores?.trim()
          ? { create: [{ nombre: dto.autores.trim(), orden: 0 }] }
          : undefined,
        secciones: {
          create: secciones.map((seccion, orden) => ({
            nombre: seccion.nombre,
            orden,
            ingredientes: {
              create: seccion.ingredientes.map((texto, i) => ({
                texto,
                orden: i,
              })),
            },
            pasos: {
              create: seccion.pasos.map((texto, i) => ({ texto, orden: i })),
            },
          })),
        },
        insumos: {
          create: insumoIds.map((productoId) => ({ producto_id: productoId })),
        },
      },
      include: INCLUDE,
    });

    return receta;
  }

  async update(id: string, dto: UpdateRecetaDto) {
    const existente = await this.findOne(id);

    const tocaSecciones =
      dto.ingredientes !== undefined || dto.preparacion !== undefined;
    const secciones = tocaSecciones
      ? planSecciones(
          dto.ingredientes ?? this.seccionesAIngredientes(existente),
          dto.preparacion ?? this.seccionesAPreparacion(existente),
        )
      : [];
    const insumoIds = tocaSecciones
      ? await this.detectarInsumos(secciones)
      : [];

    await this.prisma.$transaction(
      async (tx) => {
        await tx.receta.update({
          where: { id: existente.id },
          data: {
            ...(dto.nombre !== undefined && { nombre: dto.nombre.trim() }),
            ...(dto.categoria !== undefined && { categoria: dto.categoria }),
            ...(dto.contexto !== undefined && { contexto: dto.contexto }),
            ...(dto.imagen !== undefined && { imagen_url: dto.imagen }),
          },
        });

        if (dto.autores !== undefined) {
          await tx.recetaAutor.deleteMany({
            where: { receta_id: existente.id },
          });
          if (dto.autores.trim()) {
            await tx.recetaAutor.create({
              data: {
                receta_id: existente.id,
                nombre: dto.autores.trim(),
                orden: 0,
              },
            });
          }
        }

        if (tocaSecciones) {
          await tx.recetaSeccion.deleteMany({
            where: { receta_id: existente.id },
          });
          for (const [orden, seccion] of secciones.entries()) {
            await tx.recetaSeccion.create({
              data: {
                receta_id: existente.id,
                nombre: seccion.nombre,
                orden,
                ingredientes: {
                  create: seccion.ingredientes.map((texto, i) => ({
                    texto,
                    orden: i,
                  })),
                },
                pasos: {
                  create: seccion.pasos.map((texto, i) => ({
                    texto,
                    orden: i,
                  })),
                },
              },
            });
          }

          await tx.recetaInsumo.deleteMany({
            where: { receta_id: existente.id },
          });
          if (insumoIds.length) {
            await tx.recetaInsumo.createMany({
              data: insumoIds.map((productoId) => ({
                receta_id: existente.id,
                producto_id: productoId,
              })),
              skipDuplicates: true,
            });
          }
        }
      },
      { maxWait: 10_000, timeout: 20_000 },
    );

    return this.findOne(String(existente.id));
  }

  async remove(id: string) {
    const existente = await this.findOne(id);
    await this.prisma.receta.update({
      where: { id: existente.id },
      data: { deleted_at: new Date() },
    });
    return { deleted: true };
  }

  /**
   * Vincula automáticamente `receta_insumos`: productos del catálogo cuyo
   * nombre aparece en el texto de los ingredientes (normalizado sin tildes).
   */
  private async detectarInsumos(secciones: SeccionPlan[]): Promise<bigint[]> {
    const texto = normalizar(
      secciones.flatMap((s) => s.ingredientes).join(' | '),
    );
    if (!texto) return [];

    const productos = await this.prisma.producto.findMany({
      where: { deleted_at: null },
      select: { id: true, nombre: true },
    });

    return productos
      .filter((p) => texto.includes(normalizar(p.nombre)))
      .map((p) => p.id);
  }

  /** Reconstruye la forma UI de ingredientes desde la receta persistida. */
  private seccionesAIngredientes(
    receta: Awaited<ReturnType<RecetasService['findOne']>>,
  ): IngredienteSeccionDto[] {
    return receta.secciones
      .filter((s) => s.ingredientes.length > 0)
      .map((s) => ({
        seccion: s.nombre,
        items: s.ingredientes.map((i) => i.texto),
      }));
  }

  private seccionesAPreparacion(
    receta: Awaited<ReturnType<RecetasService['findOne']>>,
  ): PreparacionSeccionDto[] {
    return receta.secciones
      .filter((s) => s.pasos.length > 0)
      .map((s) => ({ seccion: s.nombre, pasos: s.pasos.map((p) => p.texto) }));
  }
}

function normalizar(texto: string): string {
  return texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}
