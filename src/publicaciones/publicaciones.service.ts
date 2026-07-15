import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, estado_publicacion } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { NotificacionesService } from '../notificaciones/notificaciones.service';
import { paginate } from '../common/dto/pagination.dto';
import { mesAbbrANumero } from '../common/utils/meses';
import {
  CicloDto,
  ListPublicacionesDto,
  UpdatePublicacionDto,
  UpsertPublicacionDto,
} from './dto/publicacion.dto';

const INCLUDE = {
  autor_contacto: { select: { id: true, nombre: true, organizacion: true } },
  producto: { select: { id: true, nombre: true } },
  categoria_propuesta: { select: { id: true, nombre: true } },
  ubicacion: { select: { id: true, nombre: true } },
  ciclos: { orderBy: { orden: 'asc' } },
} satisfies Prisma.PublicacionInclude;

/** Referencia al producto: FK a producto real o a categoría propuesta. */
type ProductoRef = {
  producto_id: bigint | null;
  categoria_propuesta_id: bigint | null;
};

@Injectable()
export class PublicacionesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificaciones: NotificacionesService,
  ) {}

  async list(query: ListPublicacionesDto) {
    const where: Prisma.PublicacionWhereInput = {
      deleted_at: null,
      ...(query.estado && { estado: query.estado }),
      ...(query.search && {
        titulo: { contains: query.search, mode: 'insensitive' },
      }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.publicacion.findMany({
        where,
        include: INCLUDE,
        orderBy: [{ fecha_publicacion: 'desc' }, { created_at: 'desc' }],
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.publicacion.count({ where }),
    ]);

    return paginate(data, total, query);
  }

  async findOne(id: string) {
    const publicacion = await this.byId(id);
    if (!publicacion) throw new NotFoundException('Publicación no encontrada.');
    return publicacion;
  }

  async create(dto: UpsertPublicacionDto) {
    const ref = await this.resolveProducto(dto.producto);
    const autorId = await this.resolveAutor(dto.autor, dto.organizacion);
    const ubicacionId = await this.resolveUbicacion(dto.ubicacion);

    const publicacion = await this.prisma.publicacion.create({
      data: {
        titulo: dto.titulo.trim(),
        descripcion: dto.descripcion ?? null,
        categoria_texto: dto.tipo ?? null,
        imagen_url: dto.imagen ?? null,
        fecha_publicacion: parseFecha(dto.fecha),
        autor_contacto_id: autorId,
        ubicacion_id: ubicacionId,
        producto_id: ref.producto_id,
        categoria_propuesta_id: ref.categoria_propuesta_id,
        ciclos: { create: cicloRows(dto.ciclos) },
      },
      include: INCLUDE,
    });
    return publicacion;
  }

  async update(id: string, dto: UpdatePublicacionDto) {
    const existente = await this.findOne(id);

    const ref =
      dto.producto !== undefined
        ? await this.resolveProducto(dto.producto)
        : undefined;
    const autorId =
      dto.autor !== undefined || dto.organizacion !== undefined
        ? await this.resolveAutor(
            dto.autor ?? existente.autor_contacto?.nombre,
            dto.organizacion,
          )
        : undefined;
    const ubicacionId =
      dto.ubicacion !== undefined
        ? await this.resolveUbicacion(dto.ubicacion)
        : undefined;

    await this.prisma.$transaction(
      async (tx) => {
        await tx.publicacion.update({
          where: { id: existente.id },
          data: {
            ...(dto.titulo !== undefined && { titulo: dto.titulo.trim() }),
            ...(dto.descripcion !== undefined && {
              descripcion: dto.descripcion,
            }),
            ...(dto.tipo !== undefined && { categoria_texto: dto.tipo }),
            ...(dto.imagen !== undefined && { imagen_url: dto.imagen }),
            ...(dto.fecha !== undefined && {
              fecha_publicacion: parseFecha(dto.fecha),
            }),
            ...(autorId !== undefined && { autor_contacto_id: autorId }),
            ...(ubicacionId !== undefined && { ubicacion_id: ubicacionId }),
            ...(ref !== undefined && {
              producto_id: ref.producto_id,
              categoria_propuesta_id: ref.categoria_propuesta_id,
            }),
          },
        });

        if (dto.ciclos !== undefined) {
          await tx.publicacionCiclo.deleteMany({
            where: { publicacion_id: existente.id },
          });
          const rows = cicloRows(dto.ciclos);
          if (rows.length) {
            await tx.publicacionCiclo.createMany({
              data: rows.map((r) => ({ ...r, publicacion_id: existente.id })),
            });
          }
        }
      },
      { maxWait: 10_000, timeout: 20_000 },
    );

    return this.findOne(String(existente.id));
  }

  /** Moderación: fija estado + registra revisor y fecha. */
  async setEstado(
    id: string,
    estado: estado_publicacion,
    revisorUserId: string,
  ) {
    const existente = await this.findOne(id);
    await this.prisma.publicacion.update({
      where: { id: existente.id },
      data: {
        estado,
        revisado_por: revisorUserId,
        fecha_revision: new Date(),
      },
    });

    // Al aprobar, notifica a los suscritos al producto/categoría (best-effort).
    if (estado === 'aprobado') {
      void this.notificaciones.notifyPublicacionAprobada(existente.id);
    }

    return this.findOne(String(existente.id));
  }

  async remove(id: string) {
    const existente = await this.findOne(id);
    await this.prisma.publicacion.update({
      where: { id: existente.id },
      data: { deleted_at: new Date() },
    });
    return { deleted: true };
  }

  private byId(id: string) {
    if (!/^\d+$/.test(id)) return null;
    return this.prisma.publicacion.findFirst({
      where: { id: BigInt(id), deleted_at: null },
      include: INCLUDE,
    });
  }

  /**
   * `producto` (string) → producto real si el nombre matchea; si no, categoría
   * propuesta (match-or-create). Uno de los dos queda no-nulo, satisfaciendo
   * el CHECK `chk_publicaciones_producto_o_categoria`.
   */
  private async resolveProducto(nombre?: string): Promise<ProductoRef> {
    const limpio = nombre?.trim();
    if (!limpio) {
      // Sin producto: se usa una categoría propuesta genérica para cumplir el CHECK.
      const cat = await this.matchOrCreateCategoriaPropuesta('Sin clasificar');
      return { producto_id: null, categoria_propuesta_id: cat };
    }

    const producto = await this.prisma.producto.findFirst({
      where: {
        nombre: { equals: limpio, mode: 'insensitive' },
        deleted_at: null,
      },
      select: { id: true },
    });
    if (producto) {
      return { producto_id: producto.id, categoria_propuesta_id: null };
    }

    const cat = await this.matchOrCreateCategoriaPropuesta(limpio);
    return { producto_id: null, categoria_propuesta_id: cat };
  }

  private async matchOrCreateCategoriaPropuesta(
    nombre: string,
  ): Promise<bigint> {
    const limpio = nombre.trim();
    const existente = await this.prisma.categoriaPropuesta.findFirst({
      where: { nombre: { equals: limpio, mode: 'insensitive' } },
    });
    if (existente) return existente.id;
    const creada = await this.prisma.categoriaPropuesta.create({
      data: { nombre: limpio },
    });
    return creada.id;
  }

  private async resolveAutor(
    nombre?: string,
    organizacion?: string,
  ): Promise<bigint | null> {
    const limpio = nombre?.trim();
    if (!limpio) return null;
    const existente = await this.prisma.contacto.findFirst({
      where: {
        nombre: { equals: limpio, mode: 'insensitive' },
        deleted_at: null,
      },
    });
    if (existente) return existente.id;
    const creado = await this.prisma.contacto.create({
      data: {
        nombre: limpio,
        tipo: 'productor',
        organizacion: organizacion ?? null,
      },
    });
    return creado.id;
  }

  private async resolveUbicacion(nombre?: string): Promise<number | null> {
    const limpio = nombre?.trim();
    if (!limpio || /^no especificad/i.test(limpio)) return null;
    const existente = await this.prisma.ubicacion.findFirst({
      where: { nombre: { equals: limpio, mode: 'insensitive' } },
    });
    if (existente) return existente.id;
    const creada = await this.prisma.ubicacion.create({
      data: { nombre: limpio },
    });
    return creada.id;
  }
}

/** "YYYY-MM-DD" → Date (null si vacío/ inválido). */
function parseFecha(fecha?: string): Date | null {
  if (!fecha) return null;
  const d = new Date(fecha);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Ciclos del DTO → filas de publicacion_ciclos (abbr ES → 1-12). */
function cicloRows(ciclos?: CicloDto[]) {
  return (ciclos ?? [])
    .map((c, orden) => {
      const inicio = mesAbbrANumero(c.inicio);
      const fin = c.fin ? mesAbbrANumero(c.fin) : inicio;
      return inicio && fin ? { mes_inicio: inicio, mes_fin: fin, orden } : null;
    })
    .filter(
      (r): r is { mes_inicio: number; mes_fin: number; orden: number } =>
        r !== null,
    );
}
