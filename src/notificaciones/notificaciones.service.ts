import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { paginate, PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class NotificacionesService {
  private readonly logger = new Logger(NotificacionesService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Notificaciones del usuario autenticado (más recientes primero). */
  async listForUser(userId: string, query: PaginationDto) {
    const where = { user_id: userId };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.notificacion.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.notificacion.count({ where }),
    ]);
    return paginate(data, total, query);
  }

  async countUnread(userId: string) {
    const count = await this.prisma.notificacion.count({
      where: { user_id: userId, leida: false },
    });
    return { unread: count };
  }

  async markRead(id: string, userId: string) {
    const existente = await this.prisma.notificacion.findFirst({
      where: { id: BigInt(id), user_id: userId },
    });
    if (!existente) throw new NotFoundException('Notificación no encontrada.');
    return this.prisma.notificacion.update({
      where: { id: existente.id },
      data: { leida: true },
    });
  }

  async markAllRead(userId: string) {
    const res = await this.prisma.notificacion.updateMany({
      where: { user_id: userId, leida: false },
      data: { leida: true },
    });
    return { updated: res.count };
  }

  /**
   * Genera notificaciones al aprobarse una publicación: avisa a los usuarios
   * suscritos al producto de la publicación o a su categoría. Fire-and-forget.
   */
  async notifyPublicacionAprobada(publicacionId: bigint): Promise<void> {
    try {
      const pub = await this.prisma.publicacion.findUnique({
        where: { id: publicacionId },
        include: { producto: { select: { id: true, categoria_id: true } } },
      });
      if (!pub?.producto) return; // solo notifica cuando refiere a un producto real

      const productoId = pub.producto.id;
      const categoriaId = pub.producto.categoria_id;

      const suscripciones = await this.prisma.suscripcion.findMany({
        where: {
          OR: [
            { producto_id: productoId },
            ...(categoriaId ? [{ categoria_id: categoriaId }] : []),
          ],
        },
        select: { id: true, user_id: true },
      });
      if (suscripciones.length === 0) return;

      await this.prisma.notificacion.createMany({
        data: suscripciones.map((s) => ({
          user_id: s.user_id,
          suscripcion_id: s.id,
          publicacion_id: pub.id,
          producto_id: productoId,
          mensaje: `Nueva publicación sobre un producto de tu interés: "${pub.titulo}".`,
        })),
      });
    } catch (error) {
      this.logger.warn(
        `No se pudieron generar notificaciones para publicación ${publicacionId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
