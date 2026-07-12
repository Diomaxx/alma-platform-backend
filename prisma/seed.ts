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

  await seedProductos();
}

/* ── Productos (Fase 2) — desde prisma/data/catalogo-especies.json ────────
 * Mapeo mock → relacional según PLAN_MIGRACION.md §5.2:
 * - categoria / usosGastronomicos (texto) → FK por nombre (match-or-create)
 * - propiedades[] → producto_propiedades
 * - calendarioCosecha.meses → producto_calendario (abbr → 1-12, token → enum)
 * - disponibilidad[] → contactos (match-or-create por nombre) +
 *   contacto_productos + disponibilidades (texto original en `detalle`)
 * Idempotente: upsert por slug; hijos con estrategia replace.
 */

type EspecieMock = {
  id: string;
  nombre: string;
  nombreCientifico?: string;
  imageSrc?: string;
  categoria?: string;
  descripcion?: string;
  esencia?: string;
  propiedades?: string[];
  usosGastronomicos?: string[];
  calendarioCosecha?: {
    temporadaPrincipal?: string;
    mensaje?: string;
    meses?: Array<{ mes: string; estado: string }>;
  };
  disponibilidad?: Array<{
    productor: string;
    estado: string;
    accion: string;
  }>;
};

const MES_NUM: Record<string, number> = {
  ENE: 1,
  FEB: 2,
  MAR: 3,
  ABR: 4,
  MAY: 5,
  JUN: 6,
  JUL: 7,
  AGO: 8,
  SEP: 9,
  OCT: 10,
  NOV: 11,
  DIC: 12,
};

const ESTADO_CAL: Record<
  string,
  'no_disponible' | 'comienza' | 'en_temporada' | 'ultimos_dias'
> = {
  'no-disponible': 'no_disponible',
  comienza: 'comienza',
  'en-temporada': 'en_temporada',
  'ultimos-dias': 'ultimos_dias',
};

function slugify(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s-]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Tipo de contacto por heurística del nombre del productor del mock. */
function tipoContactoDe(nombre: string) {
  const n = nombre.toLowerCase();
  if (/(asociaci|asoc\.|cooperativa|comunidad)/.test(n))
    return 'asociacion' as const;
  if (/(agroindustrial|exportadora|empresa)/.test(n))
    return 'proveedor' as const;
  return 'productor' as const;
}

/** Estado de disponibilidad (enum) por palabras clave; el texto va a `detalle`. */
function estadoDisponibilidadDe(texto: string) {
  const t = texto.toUpperCase();
  if (/(PRÓXIMA|PROXIMA)/.test(t)) return 'en_temporada' as const;
  if (/BAJO PEDIDO/.test(t)) return 'bajo_pedido' as const;
  if (/(AGOTADO|ÚLTIMOS|ULTIMOS)/.test(t)) return 'agotado' as const;
  if (/(DISPONIBLE|ACOPIO|STOCK|SEMANAL|FRESCO)/.test(t))
    return 'disponible' as const;
  return 'consultar' as const;
}

function accionDe(texto: string) {
  const t = texto.toLowerCase();
  if (t.includes('reservar')) return 'proponer_trato' as const;
  if (t.includes('ver contacto')) return 'ver_contacto' as const;
  return 'enviar_consulta' as const;
}

async function seedProductos() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const data = require('./data/catalogo-especies.json') as {
    especies: EspecieMock[];
  };

  let creados = 0;
  for (const especie of data.especies) {
    const slug = slugify(especie.nombre);

    const categoria = especie.categoria
      ? await prisma.categoriaProducto.upsert({
          where: { nombre: especie.categoria },
          create: { nombre: especie.categoria },
          update: {},
        })
      : null;

    const base = {
      nombre: especie.nombre,
      nombre_cientifico: especie.nombreCientifico ?? null,
      categoria_id: categoria?.id ?? null,
      descripcion: especie.descripcion ?? null,
      descripcion_esencia: especie.esencia ?? null,
      imagen_url: especie.imageSrc ?? null,
      temporada_resumen: especie.calendarioCosecha?.temporadaPrincipal ?? null,
      mensaje_temporada: especie.calendarioCosecha?.mensaje ?? null,
    };

    const producto = await prisma.producto.upsert({
      where: { slug },
      create: { slug, ...base },
      update: base,
    });

    // Hijos: estrategia replace (idempotente)
    await prisma.productoPropiedad.deleteMany({
      where: { producto_id: producto.id },
    });
    if (especie.propiedades?.length) {
      await prisma.productoPropiedad.createMany({
        data: especie.propiedades.map((texto, orden) => ({
          producto_id: producto.id,
          texto,
          orden,
        })),
      });
    }

    await prisma.productoCalendario.deleteMany({
      where: { producto_id: producto.id },
    });
    const meses = (especie.calendarioCosecha?.meses ?? [])
      .map(({ mes, estado }) => ({
        producto_id: producto.id,
        mes: MES_NUM[mes.toUpperCase()],
        estado: ESTADO_CAL[estado],
      }))
      .filter((m) => m.mes && m.estado);
    if (meses.length) {
      await prisma.productoCalendario.createMany({
        data: meses,
        skipDuplicates: true,
      });
    }

    await prisma.productoUsoGastronomico.deleteMany({
      where: { producto_id: producto.id },
    });
    for (const nombreUso of especie.usosGastronomicos ?? []) {
      const uso = await prisma.usoGastronomico.upsert({
        where: { nombre: nombreUso },
        create: { nombre: nombreUso },
        update: {},
      });
      await prisma.productoUsoGastronomico.create({
        data: { producto_id: producto.id, uso_id: uso.id },
      });
    }

    // Disponibilidades: contacto (match-or-create) + vínculo + estados
    for (const disp of especie.disponibilidad ?? []) {
      const contacto =
        (await prisma.contacto.findFirst({
          where: { nombre: disp.productor, deleted_at: null },
        })) ??
        (await prisma.contacto.create({
          data: {
            nombre: disp.productor,
            tipo: tipoContactoDe(disp.productor),
          },
        }));

      const vinculo = await prisma.contactoProducto.upsert({
        where: {
          contacto_id_producto_id: {
            contacto_id: contacto.id,
            producto_id: producto.id,
          },
        },
        create: { contacto_id: contacto.id, producto_id: producto.id },
        update: {},
      });

      await prisma.contactoProductoDisponibilidad.deleteMany({
        where: { contacto_producto_id: vinculo.id },
      });
      await prisma.contactoProductoDisponibilidad.create({
        data: {
          contacto_producto_id: vinculo.id,
          estado: estadoDisponibilidadDe(disp.estado),
          accion: accionDe(disp.accion),
          detalle: disp.estado,
        },
      });
    }

    creados++;
  }
  console.log(
    `✔ productos: ${creados} (con calendario, propiedades, usos y disponibilidades)`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
