import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { paginate } from '../common/dto/pagination.dto';
import {
  CreateContactoDto,
  ListContactosDto,
  UpdateContactoDto,
} from './dto/contacto.dto';

const INCLUDE = {
  ubicacion: { select: { id: true, nombre: true } },
  contacto_productos: {
    where: { deleted_at: null, producto: { deleted_at: null } },
    include: { producto: { select: { id: true, nombre: true } } },
  },
} satisfies Prisma.ContactoInclude;

@Injectable()
export class ContactosService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListContactosDto) {
    const where: Prisma.ContactoWhereInput = {
      deleted_at: null,
      ...(query.tipo && { tipo: query.tipo }),
      ...(query.search && {
        OR: [
          { nombre: { contains: query.search, mode: 'insensitive' } },
          { organizacion: { contains: query.search, mode: 'insensitive' } },
        ],
      }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.contacto.findMany({
        where,
        include: INCLUDE,
        orderBy: { nombre: 'asc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.contacto.count({ where }),
    ]);

    return paginate(data, total, query);
  }

  async findOne(id: string) {
    const contacto = await this.byId(id);
    if (!contacto) throw new NotFoundException('Contacto no encontrado.');
    return contacto;
  }

  async create(dto: CreateContactoDto) {
    const ubicacionId = await this.resolveUbicacion(dto.ubicacion);
    const productoIds = await this.resolveProductos(dto.productos);

    const contacto = await this.prisma.contacto.create({
      data: {
        nombre: dto.nombre.trim(),
        tipo: dto.tipo,
        organizacion: dto.organizacion ?? null,
        telefono: dto.telefono ?? null,
        email: dto.email ?? null,
        ubicacion_id: ubicacionId,
        direccion: dto.direccion ?? null,
        descripcion: dto.descripcion ?? null,
        contacto_productos: {
          create: productoIds.map((producto_id) => ({ producto_id })),
        },
      },
      include: INCLUDE,
    });
    return contacto;
  }

  async update(id: string, dto: UpdateContactoDto) {
    const existente = await this.findOne(id);
    const ubicacionId =
      dto.ubicacion !== undefined
        ? await this.resolveUbicacion(dto.ubicacion)
        : undefined;
    const productoIds =
      dto.productos !== undefined
        ? await this.resolveProductos(dto.productos)
        : undefined;

    await this.prisma.$transaction(
      async (tx) => {
        await tx.contacto.update({
          where: { id: existente.id },
          data: {
            ...(dto.nombre !== undefined && { nombre: dto.nombre.trim() }),
            ...(dto.tipo !== undefined && { tipo: dto.tipo }),
            ...(dto.organizacion !== undefined && {
              organizacion: dto.organizacion,
            }),
            ...(dto.telefono !== undefined && { telefono: dto.telefono }),
            ...(dto.email !== undefined && { email: dto.email }),
            ...(dto.direccion !== undefined && { direccion: dto.direccion }),
            ...(dto.descripcion !== undefined && {
              descripcion: dto.descripcion,
            }),
            ...(ubicacionId !== undefined && { ubicacion_id: ubicacionId }),
          },
        });

        if (productoIds !== undefined) {
          // Replace del set de productos (soft-delete de vínculos previos).
          await tx.contactoProducto.deleteMany({
            where: { contacto_id: existente.id },
          });
          if (productoIds.length) {
            await tx.contactoProducto.createMany({
              data: productoIds.map((producto_id) => ({
                contacto_id: existente.id,
                producto_id,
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
    await this.prisma.contacto.update({
      where: { id: existente.id },
      data: { deleted_at: new Date() },
    });
    return { deleted: true };
  }

  private byId(id: string) {
    if (!/^\d+$/.test(id)) return null;
    return this.prisma.contacto.findFirst({
      where: { id: BigInt(id), deleted_at: null },
      include: INCLUDE,
    });
  }

  private async resolveUbicacion(nombre?: string): Promise<number | null> {
    const limpio = nombre?.trim();
    if (!limpio) return null;
    const existente = await this.prisma.ubicacion.findFirst({
      where: { nombre: { equals: limpio, mode: 'insensitive' } },
    });
    if (existente) return existente.id;
    const creada = await this.prisma.ubicacion.create({
      data: { nombre: limpio },
    });
    return creada.id;
  }

  /** Nombres de producto → ids (solo matchea existentes; no crea productos). */
  private async resolveProductos(nombres?: string[]): Promise<bigint[]> {
    if (!nombres?.length) return [];
    const ids: bigint[] = [];
    for (const nombre of nombres) {
      const limpio = nombre.trim();
      if (!limpio) continue;
      const producto = await this.prisma.producto.findFirst({
        where: {
          nombre: { equals: limpio, mode: 'insensitive' },
          deleted_at: null,
        },
        select: { id: true },
      });
      if (producto) ids.push(producto.id);
    }
    return ids;
  }
}
