import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateSuscripcionDto } from './dto/suscripcion.dto';

const INCLUDE = {
  producto: { select: { id: true, nombre: true, slug: true } },
  categoria: { select: { id: true, nombre: true } },
};

@Injectable()
export class SuscripcionesService {
  constructor(private readonly prisma: PrismaService) {}

  listForUser(userId: string) {
    return this.prisma.suscripcion.findMany({
      where: { user_id: userId },
      include: INCLUDE,
      orderBy: { created_at: 'desc' },
    });
  }

  async create(userId: string, dto: CreateSuscripcionDto) {
    const tieneProducto = dto.productoId != null;
    const tieneCategoria = dto.categoriaId != null;
    if (tieneProducto === tieneCategoria) {
      throw new BadRequestException(
        'Indica exactamente un producto o una categoría (no ambos).',
      );
    }

    // Idempotente: reutiliza la suscripción existente si ya existe (los índices
    // únicos parciales ux_suscripciones_user_* también lo garantizan en DB).
    const existente = await this.prisma.suscripcion.findFirst({
      where: {
        user_id: userId,
        producto_id: dto.productoId ?? null,
        categoria_id: dto.categoriaId ?? null,
      },
      include: INCLUDE,
    });
    if (existente) return existente;

    return this.prisma.suscripcion.create({
      data: {
        user_id: userId,
        producto_id: dto.productoId ?? null,
        categoria_id: dto.categoriaId ?? null,
      },
      include: INCLUDE,
    });
  }

  async remove(id: string, userId: string) {
    const existente = await this.prisma.suscripcion.findFirst({
      where: { id: BigInt(id), user_id: userId },
    });
    if (!existente) throw new NotFoundException('Suscripción no encontrada.');
    await this.prisma.suscripcion.delete({ where: { id: existente.id } });
    return { deleted: true };
  }
}
