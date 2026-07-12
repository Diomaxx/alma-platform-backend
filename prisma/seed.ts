import { PrismaClient } from '@prisma/client';

/**
 * Seed de catálogos (Fase 0 del plan de migración).
 *
 * Solo tablas de referencia. Los datos de dominio (productos, recetas, menús,
 * publicaciones, intercambios) se siembran en su fase correspondiente, cuando
 * se cierren sus decisiones de mapeo (ver PLAN_MIGRACION.md §5).
 *
 * Los valores provienen de los mocks reales del frontend (AMADAS-Innovahack):
 * catalogoData.json, menus.json, intercambioData.json y el wizard de registro.
 * Idempotente: upsert por nombre único.
 */
const prisma = new PrismaClient();

const CATEGORIAS_PRODUCTO = [
  'Nuez / Semilla',
  'Fruta',
  'Aceite / Fruta',
  'Raíz',
  'Infusión',
  'Miel',
];

const USOS_GASTRONOMICOS = [
  'Repostería fina',
  'Aceite prensado en frío',
  'Snacks tostados',
  'Bowls energéticos',
  'Jugos',
  'Helados artesanales',
  'Postres saludables',
  'Frituras',
  'Aderezos',
  'Pulpa fresca',
  'Refrescos tradicionales',
  'Refrescos',
  'Dulces tradicionales',
  'Harinas',
  'Aceite de cocina',
  'Horneados (cuñapé, pan de arroz)',
  'Frita',
  'Hervida',
  'Base de chicha',
  'Infusiones calientes',
  'Refrescos fríos',
  'Aromatizar postres',
  'Caldos ligeros',
  'Endulzante natural',
  'Infusiones',
  'Aderezos gourmet',
  'Repostería',
  'Snack',
  'Leche vegetal',
  'Aceite fino',
  'Leche de majo',
  'Helados',
  'Postres',
  'Aceite de cocina fina',
  'Consumo fresco',
  'Mermeladas',
  'Cócteles',
  'Uso medicinal',
  'Aceites tradicionales',
  'Macerados',
  'Snack tostado',
  'Sustituto del cacao',
  'Especia aromática',
  'Mazamorras',
  'Decoración comestible',
  'Salsas',
  'Ensaladas',
  'Marinados',
  'Infusiones aromáticas',
  'Ceviches',
  'Aderezos frescos',
  'Salsas caseras',
];

const CATEGORIAS_MENU = [
  'Gastronomia de Autor',
  'Saberes Ancestrales',
  'Concepto Bistro',
];

const TAGS = [
  'Almendra Chiquitana',
  'Miel Melipona',
  'Sujo',
  'Asai',
  'Copoazu',
  'Yuca',
  'Paja Cedron',
  'Palmito',
  'Achiote',
  'Frutos Silvestres',
  'Sal de Roca',
];

/** Roles en la cadena productiva (wizard de registro de productores). */
const USOS_PERFIL = [
  'Produzco o recolecto',
  'Transformo o proceso',
  'Distribuyo o comercializo',
  'Ofrezco servicios',
  'Otro rol en la cadena',
];

/** nombre + departamento (default "Santa Cruz" en el schema). */
const UBICACIONES: Array<{ nombre: string; departamento?: string }> = [
  { nombre: 'Santa Cruz' },
  { nombre: 'San Ignacio' },
  { nombre: 'San José de Chiquitos' },
  { nombre: 'Concepción' },
  { nombre: 'Roboré' },
  { nombre: 'Beni', departamento: 'Beni' },
];

async function seedByNombre(
  label: string,
  nombres: string[],
  upsert: (nombre: string, orden: number) => Promise<unknown>,
) {
  for (const [orden, nombre] of nombres.entries()) {
    await upsert(nombre, orden);
  }
  console.log(`✔ ${label}: ${nombres.length}`);
}

async function main() {
  await seedByNombre(
    'categorias_producto',
    CATEGORIAS_PRODUCTO,
    (nombre, orden) =>
      prisma.categoriaProducto.upsert({
        where: { nombre },
        create: { nombre, orden },
        update: { orden },
      }),
  );

  await seedByNombre(
    'usos_gastronomicos',
    USOS_GASTRONOMICOS,
    (nombre, orden) =>
      prisma.usoGastronomico.upsert({
        where: { nombre },
        create: { nombre, orden },
        update: { orden },
      }),
  );

  await seedByNombre('categorias_menu', CATEGORIAS_MENU, (nombre, orden) =>
    prisma.categoriaMenu.upsert({
      where: { nombre },
      create: { nombre, orden },
      update: { orden },
    }),
  );

  await seedByNombre('tags', TAGS, (nombre, orden) =>
    prisma.tag.upsert({
      where: { nombre },
      create: { nombre, orden },
      update: { orden },
    }),
  );

  await seedByNombre('usos_perfil', USOS_PERFIL, (nombre, orden) =>
    prisma.usoPerfil.upsert({
      where: { nombre },
      create: { nombre, orden },
      update: { orden },
    }),
  );

  for (const { nombre, departamento = 'Santa Cruz' } of UBICACIONES) {
    const existente = await prisma.ubicacion.findFirst({
      where: { nombre, departamento },
    });
    if (!existente) {
      await prisma.ubicacion.create({ data: { nombre, departamento } });
    }
  }
  console.log(`✔ ubicaciones: ${UBICACIONES.length}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
