import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

type Conteo = { clave: string; label: string; valor: number };

/** Agrupa una lista por una clave string y devuelve conteos ordenados desc. */
function contar<T>(items: T[], clave: (item: T) => string): Conteo[] {
  const mapa = new Map<string, number>();
  for (const item of items) {
    const k = clave(item);
    mapa.set(k, (mapa.get(k) ?? 0) + 1);
  }
  return [...mapa.entries()]
    .map(([k, valor]) => ({ clave: k, label: k, valor }))
    .sort((a, b) => b.valor - a.valor);
}

/**
 * Métricas agregadas para el dashboard admin y el reporte PDF. Reemplaza el
 * cálculo cliente que leía 4 colecciones de Firestore por separado.
 */
@Injectable()
export class StatsService {
  constructor(private readonly prisma: PrismaService) {}

  async overview() {
    const mesActual = new Date().getMonth() + 1; // 1-12

    const [
      productos,
      recetas,
      publicaciones,
      contactos,
      pendientes,
      aprobadas,
      rechazadas,
      enTemporada,
      recientes,
    ] = await this.prisma.$transaction([
      this.prisma.producto.count({ where: { deleted_at: null } }),
      this.prisma.receta.count({ where: { deleted_at: null } }),
      this.prisma.publicacion.count({ where: { deleted_at: null } }),
      this.prisma.contacto.count({ where: { deleted_at: null } }),
      this.prisma.publicacion.count({
        where: { deleted_at: null, estado: 'pendiente' },
      }),
      this.prisma.publicacion.count({
        where: { deleted_at: null, estado: 'aprobado' },
      }),
      this.prisma.publicacion.count({
        where: { deleted_at: null, estado: 'rechazado' },
      }),
      // "En temporada" = productos con calendario en_temporada en el mes actual.
      this.prisma.producto.count({
        where: {
          deleted_at: null,
          calendario: { some: { mes: mesActual, estado: 'en_temporada' } },
        },
      }),
      this.prisma.publicacion.findMany({
        where: { deleted_at: null },
        orderBy: [{ fecha_publicacion: 'desc' }, { created_at: 'desc' }],
        take: 8,
        select: {
          titulo: true,
          estado: true,
          fecha_publicacion: true,
          autor_contacto: { select: { nombre: true } },
        },
      }),
    ]);

    // Breakdowns (agrupados en JS; los volúmenes son pequeños).
    const [prodRows, contactoRows, recetaRows] = await Promise.all([
      this.prisma.producto.findMany({
        where: { deleted_at: null },
        select: { categoria: { select: { nombre: true } } },
      }),
      this.prisma.contacto.findMany({
        where: { deleted_at: null },
        select: { tipo: true },
      }),
      this.prisma.receta.findMany({
        where: { deleted_at: null },
        select: { categoria: true },
      }),
    ]);

    return {
      totals: { productos, recetas, publicaciones, contactos },
      publicaciones: { pendientes, aprobadas, rechazadas },
      productosEnTemporada: enTemporada,
      mes: mesActual,
      breakdowns: {
        productosPorCategoria: contar(
          prodRows,
          (p) => p.categoria?.nombre ?? 'Sin categoría',
        ),
        contactosPorTipo: contar(contactoRows, (c) => c.tipo),
        recetasPorCategoria: contar(recetaRows, (r) => r.categoria),
        publicacionesPorEstado: [
          { clave: 'aprobado', label: 'Aprobado', valor: aprobadas },
          { clave: 'pendiente', label: 'Pendiente', valor: pendientes },
          { clave: 'rechazado', label: 'Rechazado', valor: rechazadas },
        ] as Conteo[],
      },
      publicacionesRecientes: recientes.map((p) => ({
        titulo: p.titulo,
        autor: p.autor_contacto?.nombre ?? '',
        estado: p.estado,
        fecha: p.fecha_publicacion
          ? p.fecha_publicacion.toISOString().slice(0, 10)
          : '',
      })),
    };
  }
}
