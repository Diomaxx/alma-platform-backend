import { Injectable, Logger } from '@nestjs/common';
import { Prisma, categoria_actividad } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { paginate } from '../common/dto/pagination.dto';
import { ListActividadDto } from './dto/actividad.dto';

/** Datos para registrar una entrada de actividad (feed del admin). */
export type LogActividadInput = {
  titulo: string;
  descripcion: string;
  /** aprobacion | rechazo | edicion | creacion | eliminacion | suscripcion */
  accion: string;
  categoria?: categoria_actividad;
  autorUserId?: string;
  autorNombre?: string;
  productoId?: bigint;
  publicacionId?: bigint;
  contactoId?: bigint;
};

@Injectable()
export class ActividadService {
  private readonly logger = new Logger(ActividadService.name);

  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListActividadDto) {
    const where: Prisma.ActividadWhereInput = {
      ...(query.categoria && { categoria: query.categoria }),
      ...(query.search && {
        OR: [
          { titulo: { contains: query.search, mode: 'insensitive' } },
          { descripcion: { contains: query.search, mode: 'insensitive' } },
        ],
      }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.actividad.findMany({
        where,
        orderBy: { fecha: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.actividad.count({ where }),
    ]);

    return paginate(data, total, query);
  }

  /**
   * Registra una entrada de actividad. Fire-and-forget: nunca hace fallar la
   * mutación que la origina (igual que el `logActividad` tolerante del front).
   * Llamar con `void` desde los controllers tras la operación principal.
   */
  async log(input: LogActividadInput): Promise<void> {
    try {
      await this.prisma.actividad.create({
        data: {
          titulo: input.titulo,
          descripcion: input.descripcion,
          accion: input.accion,
          categoria: input.categoria ?? 'sistema',
          autor_user_id: input.autorUserId ?? null,
          autor_nombre: input.autorNombre ?? 'Admin',
          producto_id: input.productoId ?? null,
          publicacion_id: input.publicacionId ?? null,
          contacto_id: input.contactoId ?? null,
        },
      });
    } catch (error) {
      this.logger.warn(
        `No se pudo registrar actividad "${input.titulo}": ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
