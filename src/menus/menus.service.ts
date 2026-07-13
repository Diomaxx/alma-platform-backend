import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { paginate } from '../common/dto/pagination.dto';
import { CreateMenuDto, ListMenusDto, UpdateMenuDto } from './dto/menu.dto';

const LIST_INCLUDE = {
  restaurante: { select: { id: true, nombre: true, tipo: true } },
  categoria: true,
  tags: { include: { tag: true } },
  star_ingrediente: { select: { id: true, nombre: true, slug: true } },
} satisfies Prisma.MenuInclude;

const DETAIL_INCLUDE = {
  ...LIST_INCLUDE,
  courses: {
    orderBy: { orden: 'asc' },
    include: { platos: { orderBy: { orden: 'asc' } } },
  },
  creaciones_firma: { orderBy: { orden: 'asc' } },
} satisfies Prisma.MenuInclude;

/** "Bs. 165" | 165 → 165 (null si no se puede parsear). */
function parsePrecio(precio: string | number | undefined): number | null {
  if (precio === undefined || precio === null) return null;
  if (typeof precio === 'number')
    return Number.isFinite(precio) ? precio : null;
  // Primer número del texto, ignorando prefijos como "Bs." (cuyo punto rompía
  // un replace ingenuo: "Bs. 195" → ".195" → 0.195).
  const match = precio.match(/\d+(?:[.,]\d+)?/);
  if (!match) return null;
  const num = Number.parseFloat(match[0].replace(',', '.'));
  return Number.isFinite(num) ? num : null;
}

@Injectable()
export class MenusService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListMenusDto) {
    const where: Prisma.MenuWhereInput = {
      deleted_at: null,
      ...(query.search && {
        OR: [
          { titulo: { contains: query.search, mode: 'insensitive' } },
          {
            restaurante: {
              nombre: { contains: query.search, mode: 'insensitive' },
            },
          },
        ],
      }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.menu.findMany({
        where,
        include: LIST_INCLUDE,
        orderBy: { updated_at: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.menu.count({ where }),
    ]);

    return paginate(data, total, query);
  }

  async findOne(id: string) {
    if (!/^\d+$/.test(id)) {
      throw new NotFoundException('Menú no encontrado.');
    }
    const menu = await this.prisma.menu.findFirst({
      where: { id: BigInt(id), deleted_at: null },
      include: DETAIL_INCLUDE,
    });
    if (!menu) {
      throw new NotFoundException('Menú no encontrado.');
    }
    return menu;
  }

  async create(dto: CreateMenuDto) {
    const restauranteId = await this.resolveRestaurante(dto.restaurant);
    const categoriaId = dto.category
      ? await this.resolveCategoria(dto.category)
      : null;
    const tagIds = dto.tags?.length ? await this.resolveTags(dto.tags) : [];
    const star = await this.resolveStar(dto.starIngredient);

    const menu = await this.prisma.menu.create({
      data: {
        titulo: dto.title.trim(),
        restaurante_id: restauranteId,
        chef_nombre: dto.chef ?? null,
        summary: dto.summary ?? null,
        categoria_id: categoriaId,
        cover_image: dto.coverImage ?? null,
        featured: dto.featured ?? false,
        tagline: dto.tagline ?? null,
        concepts: dto.concepts ?? [],
        narrative: dto.narrative ?? null,
        farm_to_table_pct: dto.farmToTablePct ?? null,
        ciclo_temporada: dto.cycle ?? null,
        traceability_note: dto.note ?? null,
        eyebrow: dto.eyebrow ?? null,
        star_ingrediente_id: star.id,
        star_nombre: star.nombre,
        star_image: dto.starImage ?? null,
        quote: dto.quote ?? null,
        tags: { create: tagIds.map((tagId) => ({ tag_id: tagId })) },
        courses: {
          create: (dto.courses ?? []).map((course, orden) => ({
            titulo: course.title,
            orden,
            platos: {
              create: course.dishes.map((dish, i) => ({
                nombre: dish.name,
                descripcion: dish.description ?? null,
                orden: i,
              })),
            },
          })),
        },
        creaciones_firma: {
          create: (dto.signatureCreations ?? []).map((creacion, orden) => ({
            nombre: creacion.name,
            precio: parsePrecio(creacion.price),
            descripcion: creacion.description ?? null,
            origen: creacion.origin ?? null,
            imagen_url: creacion.image ?? null,
            orden,
          })),
        },
      },
      include: DETAIL_INCLUDE,
    });

    return menu;
  }

  async update(id: string, dto: UpdateMenuDto) {
    const existente = await this.findOne(id);

    const restauranteId =
      dto.restaurant !== undefined
        ? await this.resolveRestaurante(dto.restaurant)
        : undefined;
    const categoriaId =
      dto.category !== undefined
        ? dto.category
          ? await this.resolveCategoria(dto.category)
          : null
        : undefined;
    const tagIds =
      dto.tags !== undefined ? await this.resolveTags(dto.tags) : undefined;
    const star =
      dto.starIngredient !== undefined
        ? await this.resolveStar(dto.starIngredient)
        : undefined;

    await this.prisma.$transaction(
      async (tx) => {
        await tx.menu.update({
          where: { id: existente.id },
          data: {
            ...(dto.title !== undefined && { titulo: dto.title.trim() }),
            ...(restauranteId !== undefined && {
              restaurante_id: restauranteId,
            }),
            ...(dto.chef !== undefined && { chef_nombre: dto.chef }),
            ...(dto.summary !== undefined && { summary: dto.summary }),
            ...(categoriaId !== undefined && { categoria_id: categoriaId }),
            ...(dto.coverImage !== undefined && {
              cover_image: dto.coverImage,
            }),
            ...(dto.featured !== undefined && { featured: dto.featured }),
            ...(dto.tagline !== undefined && { tagline: dto.tagline }),
            ...(dto.concepts !== undefined && { concepts: dto.concepts }),
            ...(dto.narrative !== undefined && { narrative: dto.narrative }),
            ...(dto.farmToTablePct !== undefined && {
              farm_to_table_pct: dto.farmToTablePct,
            }),
            ...(dto.cycle !== undefined && { ciclo_temporada: dto.cycle }),
            ...(dto.note !== undefined && { traceability_note: dto.note }),
            ...(dto.eyebrow !== undefined && { eyebrow: dto.eyebrow }),
            ...(star !== undefined && {
              star_ingrediente_id: star.id,
              star_nombre: star.nombre,
            }),
            ...(dto.starImage !== undefined && { star_image: dto.starImage }),
            ...(dto.quote !== undefined && { quote: dto.quote }),
          },
        });

        if (tagIds !== undefined) {
          await tx.menuTag.deleteMany({ where: { menu_id: existente.id } });
          await tx.menuTag.createMany({
            data: tagIds.map((tagId) => ({
              menu_id: existente.id,
              tag_id: tagId,
            })),
            skipDuplicates: true,
          });
        }

        if (dto.courses !== undefined) {
          await tx.menuCourse.deleteMany({ where: { menu_id: existente.id } });
          for (const [orden, course] of dto.courses.entries()) {
            await tx.menuCourse.create({
              data: {
                menu_id: existente.id,
                titulo: course.title,
                orden,
                platos: {
                  create: course.dishes.map((dish, i) => ({
                    nombre: dish.name,
                    descripcion: dish.description ?? null,
                    orden: i,
                  })),
                },
              },
            });
          }
        }

        if (dto.signatureCreations !== undefined) {
          await tx.menuCreacionFirma.deleteMany({
            where: { menu_id: existente.id },
          });
          await tx.menuCreacionFirma.createMany({
            data: dto.signatureCreations.map((creacion, orden) => ({
              menu_id: existente.id,
              nombre: creacion.name,
              precio: parsePrecio(creacion.price),
              descripcion: creacion.description ?? null,
              origen: creacion.origin ?? null,
              imagen_url: creacion.image ?? null,
              orden,
            })),
          });
        }
      },
      { maxWait: 10_000, timeout: 20_000 },
    );

    return this.findOne(String(existente.id));
  }

  async remove(id: string) {
    const existente = await this.findOne(id);
    await this.prisma.menu.update({
      where: { id: existente.id },
      data: { deleted_at: new Date() },
    });
    return { deleted: true };
  }

  /** Match-or-create de contacto tipo restaurante por nombre. */
  private async resolveRestaurante(nombre: string): Promise<bigint> {
    const limpio = nombre.trim();
    const existente = await this.prisma.contacto.findFirst({
      where: {
        nombre: { equals: limpio, mode: 'insensitive' },
        deleted_at: null,
      },
    });
    if (existente) return existente.id;
    const creado = await this.prisma.contacto.create({
      data: { nombre: limpio, tipo: 'restaurante' },
    });
    return creado.id;
  }

  private async resolveCategoria(nombre: string): Promise<number> {
    const limpio = nombre.trim();
    const existente = await this.prisma.categoriaMenu.findFirst({
      where: { nombre: { equals: limpio, mode: 'insensitive' } },
    });
    if (existente) return existente.id;
    const creada = await this.prisma.categoriaMenu.create({
      data: { nombre: limpio },
    });
    return creada.id;
  }

  private async resolveTags(tags: string[]): Promise<number[]> {
    const ids: number[] = [];
    for (const nombre of tags) {
      const limpio = nombre.trim();
      if (!limpio) continue;
      const tag =
        (await this.prisma.tag.findFirst({
          where: { nombre: { equals: limpio, mode: 'insensitive' } },
        })) ?? (await this.prisma.tag.create({ data: { nombre: limpio } }));
      ids.push(tag.id);
    }
    return ids;
  }

  /** FK a producto solo si el nombre matchea; el texto se guarda siempre. */
  private async resolveStar(
    nombre: string | undefined,
  ): Promise<{ id: bigint | null; nombre: string | null }> {
    const limpio = nombre?.trim();
    if (!limpio) return { id: null, nombre: null };
    const producto = await this.prisma.producto.findFirst({
      where: {
        nombre: { equals: limpio, mode: 'insensitive' },
        deleted_at: null,
      },
      select: { id: true },
    });
    return { id: producto?.id ?? null, nombre: limpio };
  }
}
