import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { paginate } from '../common/dto/pagination.dto';
import {
  CreateIntercambioDto,
  ListIntercambiosDto,
  UpdateIntercambioDto,
} from './dto/intercambio.dto';
import {
  accionFromLabel,
  estadoFromLabel,
  parseRango,
  rolFromLabel,
  tipoFromLabel,
} from './intercambios.mapper';

const INCLUDE = {
  contacto: { select: { id: true, nombre: true, tipo: true } },
  categoria: { select: { id: true, nombre: true } },
  ubicacion: { select: { id: true, nombre: true } },
} satisfies Prisma.IntercambioInclude;

@Injectable()
export class IntercambiosService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListIntercambiosDto) {
    const where: Prisma.IntercambioWhereInput = {
      deleted_at: null,
      ...(query.tipo && { tipo: tipoFromLabel(query.tipo) }),
      ...(query.categoria && {
        categoria: { nombre: { equals: query.categoria, mode: 'insensitive' } },
      }),
      ...(query.search && {
        titulo: { contains: query.search, mode: 'insensitive' },
      }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.intercambio.findMany({
        where,
        include: INCLUDE,
        orderBy: { created_at: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.intercambio.count({ where }),
    ]);

    return paginate(data, total, query);
  }

  async findOne(id: string) {
    const intercambio = await this.byId(id);
    if (!intercambio) throw new NotFoundException('Intercambio no encontrado.');
    return intercambio;
  }

  /** Creación desde el formulario público. `userId` = autor autenticado. */
  async create(dto: CreateIntercambioDto, userId: string) {
    const contactoId = await this.resolveContacto(dto.productor);
    const categoriaId = await this.resolveCategoria(dto.categoria);
    const ubicacionId = await this.resolveUbicacion(dto.ubicacion);
    const rango = parseRango(dto.rango);

    return this.prisma.intercambio.create({
      data: {
        titulo: dto.titulo.trim(),
        tipo: tipoFromLabel(dto.tipo),
        estado: estadoFromLabel(dto.estado),
        accion: accionFromLabel(dto.accion),
        rol_productor: rolFromLabel(dto.rolProductor),
        busca: dto.busca ?? null,
        precio_min: rango.precio_min,
        precio_max: rango.precio_max,
        unidad_precio: rango.unidad_precio,
        imagen_url: dto.imagen ?? null,
        contacto_id: contactoId,
        categoria_id: categoriaId,
        ubicacion_id: ubicacionId,
        creado_por_user_id: userId,
        raw_payload: (dto.raw ?? undefined) as
          Prisma.InputJsonValue | undefined,
      },
      include: INCLUDE,
    });
  }

  async update(id: string, dto: UpdateIntercambioDto) {
    const existente = await this.findOne(id);

    const contactoId =
      dto.productor !== undefined
        ? await this.resolveContacto(dto.productor)
        : undefined;
    const categoriaId =
      dto.categoria !== undefined
        ? await this.resolveCategoria(dto.categoria)
        : undefined;
    const ubicacionId =
      dto.ubicacion !== undefined
        ? await this.resolveUbicacion(dto.ubicacion)
        : undefined;
    const rango = dto.rango !== undefined ? parseRango(dto.rango) : undefined;

    await this.prisma.intercambio.update({
      where: { id: existente.id },
      data: {
        ...(dto.titulo !== undefined && { titulo: dto.titulo.trim() }),
        ...(dto.tipo !== undefined && { tipo: tipoFromLabel(dto.tipo) }),
        ...(dto.estado !== undefined && {
          estado: estadoFromLabel(dto.estado),
        }),
        ...(dto.accion !== undefined && {
          accion: accionFromLabel(dto.accion),
        }),
        ...(dto.rolProductor !== undefined && {
          rol_productor: rolFromLabel(dto.rolProductor),
        }),
        ...(dto.busca !== undefined && { busca: dto.busca }),
        ...(rango !== undefined && {
          precio_min: rango.precio_min,
          precio_max: rango.precio_max,
          unidad_precio: rango.unidad_precio,
        }),
        ...(dto.imagen !== undefined && { imagen_url: dto.imagen }),
        ...(contactoId !== undefined && { contacto_id: contactoId }),
        ...(categoriaId !== undefined && { categoria_id: categoriaId }),
        ...(ubicacionId !== undefined && { ubicacion_id: ubicacionId }),
      },
      include: INCLUDE,
    });

    return this.findOne(String(existente.id));
  }

  async remove(id: string) {
    const existente = await this.findOne(id);
    await this.prisma.intercambio.update({
      where: { id: existente.id },
      data: { deleted_at: new Date() },
    });
    return { deleted: true };
  }

  private byId(id: string) {
    if (!/^\d+$/.test(id)) return null;
    return this.prisma.intercambio.findFirst({
      where: { id: BigInt(id), deleted_at: null },
      include: INCLUDE,
    });
  }

  /** contacto_id es obligatorio: match-or-create por nombre del productor. */
  private async resolveContacto(nombre: string): Promise<bigint> {
    const limpio = nombre.trim() || 'Productor independiente';
    const existente = await this.prisma.contacto.findFirst({
      where: {
        nombre: { equals: limpio, mode: 'insensitive' },
        deleted_at: null,
      },
    });
    if (existente) return existente.id;
    const creado = await this.prisma.contacto.create({
      data: { nombre: limpio, tipo: 'productor' },
    });
    return creado.id;
  }

  private async resolveCategoria(nombre?: string): Promise<number | null> {
    const limpio = nombre?.trim();
    if (!limpio) return null;
    const existente = await this.prisma.categoriaProducto.findFirst({
      where: { nombre: { equals: limpio, mode: 'insensitive' } },
    });
    if (existente) return existente.id;
    const creada = await this.prisma.categoriaProducto.create({
      data: { nombre: limpio },
    });
    return creada.id;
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
