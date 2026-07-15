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
/**
 * El seed hace cientos de queries secuenciales; el pooler (pgbouncer,
 * connection_limit=1) cierra la conexión a mitad de camino (P1017). Se usa la
 * conexión directa (DIRECT_URL, puerto 5432) que es justo para esto.
 */
const prisma = new PrismaClient({
  datasources: {
    db: { url: process.env.DIRECT_URL ?? process.env.DATABASE_URL },
  },
});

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
  await seedRecetas();
  await seedMenus();
  await seedContactos();
  await seedPublicaciones();
  await seedIntercambios();
  await seedActividad();
}

/* ── Actividad (Fase 5) — desde prisma/data/actividad.json ────────────────
 * Feed del admin. `fecha` (YYYY-MM-DD) → columna `fecha` (timestamp), con
 * desempate por posición para preservar el orden dentro de un mismo día.
 * Idempotente: limpia y re-inserta el set de demo (los ids del mock se
 * descartan; son datos de ejemplo, no entidades vinculadas).
 */

type ActividadMock = {
  id: string;
  titulo: string;
  descripcion: string;
  accion: string;
  categoria: 'productor' | 'asociacion' | 'tienda' | 'proveedor' | 'sistema';
  fecha: string;
  autor?: string;
};

async function seedActividad() {
  const actividades = loadData<ActividadMock[]>('actividad.json');
  const total = actividades.length;

  // Reemplaza solo las entradas de demo (las generadas por mutaciones reales
  // no tienen estos títulos exactos; para el seed limpiamos las de ejemplo).
  await prisma.actividad.deleteMany({
    where: {
      titulo: { in: actividades.map((a) => a.titulo) },
      autor_nombre: 'Admin',
    },
  });

  for (const [index, mock] of actividades.entries()) {
    // fecha + desempate (ms) para orden estable dentro del mismo día
    const base = new Date(`${mock.fecha}T00:00:00`);
    const fecha = new Date(base.getTime() + (total - index) * 1000);
    await prisma.actividad.create({
      data: {
        titulo: mock.titulo,
        descripcion: mock.descripcion,
        accion: mock.accion,
        categoria: mock.categoria,
        autor_nombre: mock.autor ?? 'Admin',
        fecha,
      },
    });
  }
  console.log(`✔ actividad: ${total} entradas de demo`);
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

/* ── Recetas (Fase 3) — desde prisma/data/recetario.json ──────────────────
 * - autores (string completo) → UNA fila en receta_autores (no se separa)
 * - ingredientes/preparacion → receta_secciones unificadas por nombre
 * - receta_insumos ← productos cuyo nombre aparece en los ingredientes
 * Idempotente: matchea por nombre; hijos con estrategia replace.
 */

type RecetaMock = {
  id: number;
  imagen?: string;
  nombre: string;
  categoria: 'salada' | 'dulce' | 'coctel' | 'base';
  autores?: string;
  contexto?: string;
  ingredientes: Array<{ seccion: string | null; items: string[] }>;
  preparacion: Array<{ seccion: string | null; pasos: string[] }>;
};

function normalizarTexto(texto: string): string {
  return texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

async function seedRecetas() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const recetario = require('./data/recetario.json') as {
    recetas: RecetaMock[];
  };
  const productos = await prisma.producto.findMany({
    where: { deleted_at: null },
    select: { id: true, nombre: true },
  });

  let creadas = 0;
  for (const mock of recetario.recetas) {
    const existente = await prisma.receta.findFirst({
      where: { nombre: mock.nombre },
    });
    const receta = existente
      ? await prisma.receta.update({
          where: { id: existente.id },
          data: {
            categoria: mock.categoria,
            contexto: mock.contexto ?? null,
            imagen_url: mock.imagen ?? null,
          },
        })
      : await prisma.receta.create({
          data: {
            nombre: mock.nombre,
            categoria: mock.categoria,
            contexto: mock.contexto ?? null,
            imagen_url: mock.imagen ?? null,
          },
        });

    // autores: una sola fila con el texto completo
    await prisma.recetaAutor.deleteMany({ where: { receta_id: receta.id } });
    if (mock.autores?.trim()) {
      await prisma.recetaAutor.create({
        data: { receta_id: receta.id, nombre: mock.autores.trim(), orden: 0 },
      });
    }

    // secciones unificadas por nombre (ingredientes + preparación)
    await prisma.recetaSeccion.deleteMany({ where: { receta_id: receta.id } });
    const nombres = new Map<
      string,
      { nombre: string | null; items: string[]; pasos: string[] }
    >();
    const ordenSecciones: Array<{
      nombre: string | null;
      items: string[];
      pasos: string[];
    }> = [];
    const obtener = (nombre: string | null) => {
      const key = nombre?.trim() || '';
      let s = nombres.get(key);
      if (!s) {
        s = { nombre: nombre?.trim() || null, items: [], pasos: [] };
        nombres.set(key, s);
        ordenSecciones.push(s);
      }
      return s;
    };
    for (const sec of mock.ingredientes ?? []) {
      obtener(sec.seccion).items.push(...sec.items);
    }
    for (const sec of mock.preparacion ?? []) {
      obtener(sec.seccion).pasos.push(...sec.pasos);
    }

    for (const [orden, sec] of ordenSecciones.entries()) {
      await prisma.recetaSeccion.create({
        data: {
          receta_id: receta.id,
          nombre: sec.nombre,
          orden,
          ingredientes: {
            create: sec.items.map((texto, i) => ({ texto, orden: i })),
          },
          pasos: {
            create: sec.pasos.map((texto, i) => ({ texto, orden: i })),
          },
        },
      });
    }

    // insumos: productos cuyo nombre aparece en el texto de ingredientes
    const textoIngredientes = normalizarTexto(
      (mock.ingredientes ?? []).flatMap((s) => s.items).join(' | '),
    );
    const insumoIds = productos
      .filter((p) => textoIngredientes.includes(normalizarTexto(p.nombre)))
      .map((p) => p.id);
    await prisma.recetaInsumo.deleteMany({ where: { receta_id: receta.id } });
    if (insumoIds.length) {
      await prisma.recetaInsumo.createMany({
        data: insumoIds.map((productoId) => ({
          receta_id: receta.id,
          producto_id: productoId,
        })),
        skipDuplicates: true,
      });
    }

    creadas++;
  }
  console.log(`✔ recetas: ${creadas} (con autores, secciones e insumos)`);
}

/* ── Menús (Fase 3) — desde prisma/data/menus.json ────────────────────────
 * - restaurant (texto) → contactos tipo restaurante (match-or-create)
 * - category/tags → catálogos por nombre
 * - starIngredient → star_nombre (texto siempre) + FK si matchea producto
 * - signatureCreations.price "Bs. 165" → Decimal 165
 * - seasonalMenu.title ("Menu de Temporada") NO se persiste: es estático
 * Idempotente: matchea por título; hijos con estrategia replace.
 */

type MenuMock = {
  id: string;
  title: string;
  restaurant: string;
  chef?: string;
  summary?: string;
  category?: string;
  coverImage?: string;
  featured?: boolean;
  tags?: string[];
  tagline?: string;
  concepts?: string[];
  narrative?: string;
  signatureCreations?: Array<{
    name: string;
    price?: string;
    description?: string;
    origin?: string;
    image?: string;
  }>;
  traceability?: { farmToTablePct?: number; cycle?: string; note?: string };
  seasonalMenu?: {
    eyebrow?: string;
    starIngredient?: string;
    starImage?: string;
    quote?: string;
    courses?: Array<{
      title: string;
      dishes: Array<{ name: string; description?: string }>;
    }>;
  };
};

function precioDe(texto: string | undefined): number | null {
  if (!texto) return null;
  // Primer número del texto, ignorando prefijos como "Bs." (cuyo punto rompía
  // un replace ingenuo: "Bs. 195" → ".195" → 0.195).
  const match = texto.match(/\d+(?:[.,]\d+)?/);
  if (!match) return null;
  const num = Number.parseFloat(match[0].replace(',', '.'));
  return Number.isFinite(num) ? num : null;
}

async function seedMenus() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const menus = require('./data/menus.json') as MenuMock[];

  let creados = 0;
  for (const mock of menus) {
    const restaurante =
      (await prisma.contacto.findFirst({
        where: { nombre: mock.restaurant, deleted_at: null },
      })) ??
      (await prisma.contacto.create({
        data: { nombre: mock.restaurant, tipo: 'restaurante' },
      }));

    const categoria = mock.category
      ? await prisma.categoriaMenu.upsert({
          where: { nombre: mock.category },
          create: { nombre: mock.category },
          update: {},
        })
      : null;

    const starNombre = mock.seasonalMenu?.starIngredient?.trim() || null;
    const starProducto = starNombre
      ? await prisma.producto.findFirst({
          where: {
            nombre: { equals: starNombre, mode: 'insensitive' },
            deleted_at: null,
          },
          select: { id: true },
        })
      : null;

    const base = {
      restaurante_id: restaurante.id,
      chef_nombre: mock.chef ?? null,
      summary: mock.summary ?? null,
      categoria_id: categoria?.id ?? null,
      cover_image: mock.coverImage ?? null,
      featured: mock.featured ?? false,
      tagline: mock.tagline ?? null,
      concepts: mock.concepts ?? [],
      narrative: mock.narrative ?? null,
      farm_to_table_pct: mock.traceability?.farmToTablePct ?? null,
      ciclo_temporada: mock.traceability?.cycle ?? null,
      traceability_note: mock.traceability?.note ?? null,
      eyebrow: mock.seasonalMenu?.eyebrow ?? null,
      star_ingrediente_id: starProducto?.id ?? null,
      star_nombre: starNombre,
      star_image: mock.seasonalMenu?.starImage ?? null,
      quote: mock.seasonalMenu?.quote ?? null,
    };

    const existente = await prisma.menu.findFirst({
      where: { titulo: mock.title },
    });
    const menu = existente
      ? await prisma.menu.update({
          where: { id: existente.id },
          data: base,
        })
      : await prisma.menu.create({ data: { titulo: mock.title, ...base } });

    // tags
    await prisma.menuTag.deleteMany({ where: { menu_id: menu.id } });
    for (const nombreTag of mock.tags ?? []) {
      const tag = await prisma.tag.upsert({
        where: { nombre: nombreTag },
        create: { nombre: nombreTag },
        update: {},
      });
      await prisma.menuTag.create({
        data: { menu_id: menu.id, tag_id: tag.id },
      });
    }

    // cursos + platos
    await prisma.menuCourse.deleteMany({ where: { menu_id: menu.id } });
    for (const [orden, course] of (
      mock.seasonalMenu?.courses ?? []
    ).entries()) {
      await prisma.menuCourse.create({
        data: {
          menu_id: menu.id,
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

    // creaciones de firma
    await prisma.menuCreacionFirma.deleteMany({ where: { menu_id: menu.id } });
    for (const [orden, creacion] of (mock.signatureCreations ?? []).entries()) {
      await prisma.menuCreacionFirma.create({
        data: {
          menu_id: menu.id,
          nombre: creacion.name,
          precio: precioDe(creacion.price),
          descripcion: creacion.description ?? null,
          origen: creacion.origin ?? null,
          imagen_url: creacion.image ?? null,
          orden,
        },
      });
    }

    creados++;
  }
  console.log(`✔ menus: ${creados} (con tags, cursos, platos y creaciones)`);
}

/* ── Contactos (Fase 4) — desde prisma/data/contactos.json ────────────────
 * El board admin ahora lee contactos reales (no la colección users). Los 12
 * contactos del mock traen datos ricos; se upsertean por nombre (pueden
 * coincidir con contactos auto-creados en fases 2-3, a los que enriquecen).
 * `productos[]` (texto) → contacto_productos si el producto existe.
 */

type ContactoMock = {
  id: string;
  nombre: string;
  tipo: 'productor' | 'asociacion' | 'tienda' | 'proveedor';
  organizacion?: string;
  telefono?: string;
  email?: string;
  ubicacion?: string;
  direccion?: string;
  productos?: string[];
  descripcion?: string;
};

async function resolveUbicacionId(nombre?: string): Promise<number | null> {
  const limpio = nombre?.trim();
  if (!limpio) return null;
  const existente = await prisma.ubicacion.findFirst({
    where: { nombre: { equals: limpio, mode: 'insensitive' } },
  });
  if (existente) return existente.id;
  const creada = await prisma.ubicacion.create({ data: { nombre: limpio } });
  return creada.id;
}

/** Carga un JSON de prisma/data tipado (require: ts-node lo resuelve sync). */
function loadData<T>(file: string): T {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require(`./data/${file}`) as T;
}

async function seedContactos() {
  const contactos = loadData<ContactoMock[]>('contactos.json');
  const productos = await prisma.producto.findMany({
    where: { deleted_at: null },
    select: { id: true, nombre: true },
  });
  const norm = (s: string) => normalizarTexto(s);

  let n = 0;
  for (const mock of contactos) {
    const ubicacionId = await resolveUbicacionId(mock.ubicacion);
    const data = {
      tipo: mock.tipo,
      organizacion: mock.organizacion ?? null,
      telefono: mock.telefono ?? null,
      email: mock.email ?? null,
      ubicacion_id: ubicacionId,
      direccion: mock.direccion ?? null,
      descripcion: mock.descripcion ?? null,
    };

    const existente = await prisma.contacto.findFirst({
      where: { nombre: mock.nombre, deleted_at: null },
    });
    const contacto = existente
      ? await prisma.contacto.update({ where: { id: existente.id }, data })
      : await prisma.contacto.create({
          data: { nombre: mock.nombre, ...data },
        });

    // productos que ofrece → contacto_productos (solo los que existen)
    for (const nombreProd of mock.productos ?? []) {
      const prod = productos.find((p) => norm(p.nombre) === norm(nombreProd));
      if (!prod) continue;
      await prisma.contactoProducto.upsert({
        where: {
          contacto_id_producto_id: {
            contacto_id: contacto.id,
            producto_id: prod.id,
          },
        },
        create: { contacto_id: contacto.id, producto_id: prod.id },
        update: {},
      });
    }
    n++;
  }
  console.log(`✔ contactos: ${n} (con productos vinculados)`);
}

/* ── Publicaciones (Fase 4) — desde prisma/data/publicaciones.json ────────
 * producto (texto) → producto real o categoria_propuesta (satisface el CHECK);
 * autor+organizacion → contacto; ubicacion → FK; tipo → categoria_texto;
 * ciclos (meses ES) → publicacion_ciclos. Idempotente por título.
 */

type PublicacionMock = {
  id: string;
  titulo: string;
  descripcion?: string;
  tipo?: string;
  producto?: string;
  organizacion?: string;
  estado: 'pendiente' | 'aprobado' | 'rechazado';
  imagen?: string;
  autor?: string;
  ubicacion?: string;
  fecha?: string;
  ciclos?: Array<{ inicio: string; fin?: string }>;
};

const MES_ABBR_NUM: Record<string, number> = {
  ene: 1,
  feb: 2,
  mar: 3,
  abr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  ago: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dic: 12,
};

function mesAbbr(abbr: string): number | null {
  return MES_ABBR_NUM[abbr.trim().toLowerCase().slice(0, 3)] ?? null;
}

async function seedPublicaciones() {
  const publicaciones = loadData<PublicacionMock[]>('publicaciones.json');

  let n = 0;
  for (const mock of publicaciones) {
    // producto → producto real o categoría propuesta
    let productoId: bigint | null = null;
    let categoriaPropuestaId: bigint | null = null;
    const nombreProd = mock.producto?.trim();
    if (nombreProd) {
      const prod = await prisma.producto.findFirst({
        where: {
          nombre: { equals: nombreProd, mode: 'insensitive' },
          deleted_at: null,
        },
        select: { id: true },
      });
      if (prod) {
        productoId = prod.id;
      } else {
        const cat =
          (await prisma.categoriaPropuesta.findFirst({
            where: { nombre: { equals: nombreProd, mode: 'insensitive' } },
          })) ??
          (await prisma.categoriaPropuesta.create({
            data: { nombre: nombreProd },
          }));
        categoriaPropuestaId = cat.id;
      }
    } else {
      const cat =
        (await prisma.categoriaPropuesta.findFirst({
          where: { nombre: 'Sin clasificar' },
        })) ??
        (await prisma.categoriaPropuesta.create({
          data: { nombre: 'Sin clasificar' },
        }));
      categoriaPropuestaId = cat.id;
    }

    // autor → contacto
    let autorId: bigint | null = null;
    if (mock.autor?.trim()) {
      const autor =
        (await prisma.contacto.findFirst({
          where: { nombre: mock.autor.trim(), deleted_at: null },
        })) ??
        (await prisma.contacto.create({
          data: {
            nombre: mock.autor.trim(),
            tipo: 'productor',
            organizacion: mock.organizacion ?? null,
          },
        }));
      autorId = autor.id;
    }

    const ubicacionId = await resolveUbicacionId(mock.ubicacion);
    const fecha = mock.fecha ? new Date(mock.fecha) : null;

    const data = {
      descripcion: mock.descripcion ?? null,
      categoria_texto: mock.tipo ?? null,
      estado: mock.estado,
      imagen_url: mock.imagen ?? null,
      fecha_publicacion: fecha && !Number.isNaN(fecha.getTime()) ? fecha : null,
      autor_contacto_id: autorId,
      ubicacion_id: ubicacionId,
      producto_id: productoId,
      categoria_propuesta_id: categoriaPropuestaId,
    };

    const existente = await prisma.publicacion.findFirst({
      where: { titulo: mock.titulo },
    });
    const publicacion = existente
      ? await prisma.publicacion.update({ where: { id: existente.id }, data })
      : await prisma.publicacion.create({
          data: { titulo: mock.titulo, ...data },
        });

    // ciclos
    await prisma.publicacionCiclo.deleteMany({
      where: { publicacion_id: publicacion.id },
    });
    const ciclos = (mock.ciclos ?? [])
      .map((c, orden) => {
        const inicio = mesAbbr(c.inicio);
        const fin = c.fin ? mesAbbr(c.fin) : inicio;
        return inicio && fin
          ? {
              publicacion_id: publicacion.id,
              mes_inicio: inicio,
              mes_fin: fin,
              orden,
            }
          : null;
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);
    if (ciclos.length) {
      await prisma.publicacionCiclo.createMany({ data: ciclos });
    }
    n++;
  }
  console.log(`✔ publicaciones: ${n} (con autor, producto/categoría y ciclos)`);
}

/* ── Intercambios (Fase 4) — desde prisma/data/intercambios.json ──────────
 * productor → contacto (obligatorio); labels → enums; rango → precio_min/max;
 * categoria/ubicacion → FKs. Idempotente por título.
 */

type IntercambioMock = {
  id: string;
  titulo: string;
  tipo: 'RAW_MATERIAL' | 'SERVICIOS';
  estado: string;
  busca?: string;
  rango?: string;
  productor: string;
  rolProductor?: string;
  ubicacion?: string;
  categoria?: string;
  accion?: string;
  imagen?: string;
};

function intercambioEnums(mock: IntercambioMock) {
  const tipo = mock.tipo === 'SERVICIOS' ? 'servicios' : 'raw_material';
  const estado = /temporada/i.test(mock.estado) ? 'en_temporada' : 'disponible';
  const accion = /proponer|trato/i.test(mock.accion ?? '')
    ? 'proponer_trato'
    : 'enviar_consulta';
  let rol: 'vendedor_verificado' | 'socio_estrategico' | null = null;
  if (/socio|estrat/i.test(mock.rolProductor ?? '')) rol = 'socio_estrategico';
  else if (/vendedor/i.test(mock.rolProductor ?? ''))
    rol = 'vendedor_verificado';
  return { tipo, estado, accion, rol } as const;
}

function rangoAPrecios(rango?: string) {
  if (!rango) return { min: null, max: null, unidad: null };
  const partes = rango.split('/');
  const unidad = partes.slice(1).join('/').trim() || null;
  const nums = ((partes[0] ?? '').match(/\d+(?:[.,]\d+)?/g) ?? []).map(
    (x: string) => Number.parseFloat(x.replace(',', '.')),
  );
  return { min: nums[0] ?? null, max: nums[1] ?? null, unidad };
}

async function seedIntercambios() {
  const raw = loadData<{ intercambios: IntercambioMock[] }>(
    'intercambios.json',
  );

  let n = 0;
  for (const mock of raw.intercambios) {
    const contacto =
      (await prisma.contacto.findFirst({
        where: { nombre: mock.productor, deleted_at: null },
      })) ??
      (await prisma.contacto.create({
        data: { nombre: mock.productor, tipo: 'productor' },
      }));

    let categoriaId: number | null = null;
    if (mock.categoria?.trim()) {
      const cat =
        (await prisma.categoriaProducto.findFirst({
          where: {
            nombre: { equals: mock.categoria.trim(), mode: 'insensitive' },
          },
        })) ??
        (await prisma.categoriaProducto.create({
          data: { nombre: mock.categoria.trim() },
        }));
      categoriaId = cat.id;
    }
    const ubicacionId = await resolveUbicacionId(mock.ubicacion);
    const { tipo, estado, accion, rol } = intercambioEnums(mock);
    const precios = rangoAPrecios(mock.rango);

    const data = {
      tipo,
      estado,
      accion,
      rol_productor: rol,
      busca: mock.busca ?? null,
      precio_min: precios.min,
      precio_max: precios.max,
      unidad_precio: precios.unidad,
      imagen_url: mock.imagen ?? null,
      contacto_id: contacto.id,
      categoria_id: categoriaId,
      ubicacion_id: ubicacionId,
    };

    const existente = await prisma.intercambio.findFirst({
      where: { titulo: mock.titulo },
    });
    if (existente) {
      await prisma.intercambio.update({ where: { id: existente.id }, data });
    } else {
      await prisma.intercambio.create({
        data: { titulo: mock.titulo, ...data },
      });
    }
    n++;
  }
  console.log(`✔ intercambios: ${n} (con contacto, precios y enums)`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
