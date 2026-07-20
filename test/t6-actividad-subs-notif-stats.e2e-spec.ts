import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './support/test-app';
import { adminAuth, USER, userAuth } from './support/auth';
import { testDb, disconnectTestDb } from './support/db';

/**
 * T6 — Actividad, Suscripciones, Notificaciones, Stats.
 *
 * Actividad: feed admin + log server-side escrito por mutaciones de otros
 * módulos (async best-effort → se espera con retry). Suscripciones: producto
 * XOR categoría del usuario. Notificaciones: endpoints del usuario.
 * Stats: agregados del dashboard (admin).
 */
const P = '[T6]';

/** Reintenta hasta que `fn` sea truthy (para asserts sobre efectos async). */
async function waitFor<T>(
  fn: () => Promise<T>,
  { tries = 20, delayMs = 150 } = {},
): Promise<T> {
  let last: T;
  for (let i = 0; i < tries; i++) {
    last = await fn();
    if (last) return last;
    await new Promise((r) => setTimeout(r, delayMs));
  }
  return last!;
}

describe('T6 — Actividad / Suscripciones / Notificaciones / Stats (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await testDb().suscripcion.deleteMany({ where: { user_id: USER.id } });
    await testDb().producto.deleteMany({
      where: { nombre: { startsWith: P } },
    });
    await app.close();
    await disconnectTestDb();
  });

  // ---------------- ACTIVIDAD ----------------
  describe('Actividad', () => {
    it('GET /actividad es admin (user → 403, admin → 200)', async () => {
      await request(app.getHttpServer())
        .get('/api/actividad')
        .set('Authorization', userAuth())
        .expect(403);
      const res = await request(app.getHttpServer())
        .get('/api/actividad')
        .set('Authorization', adminAuth())
        .expect(200);
      expect(Array.isArray(res.body.data ?? res.body)).toBe(true);
    });

    it('una mutación (crear producto) escribe actividad server-side', async () => {
      const nombre = `${P} Producto actividad ${Date.now()}`;
      await request(app.getHttpServer())
        .post('/api/productos')
        .set('Authorization', adminAuth())
        .send({ nombre })
        .expect(201);

      // El log es best-effort (void) → esperamos a que aparezca.
      const row = await waitFor(() =>
        testDb().actividad.findFirst({
          where: { titulo: 'Producto agregado', descripcion: { contains: nombre } },
        }),
      );
      expect(row).toBeTruthy();
      expect(row?.accion).toBe('creacion');
    });
  });

  // ---------------- SUSCRIPCIONES ----------------
  describe('Suscripciones', () => {
    let productoId: number;
    let categoriaId: number;

    beforeAll(async () => {
      const prods = await request(app.getHttpServer()).get(
        '/api/productos?limit=1',
      );
      productoId = Number(prods.body.data[0].id);
      const cats = await request(app.getHttpServer()).get(
        '/api/catalogos/categorias-producto',
      );
      categoriaId = cats.body[0].id;
    });

    afterEach(async () => {
      await testDb().suscripcion.deleteMany({ where: { user_id: USER.id } });
    });

    it('requiere sesión (anónimo → 401)', async () => {
      await request(app.getHttpServer())
        .post('/api/suscripciones')
        .send({ productoId })
        .expect(401);
    });

    it('crea suscripción a producto y la lista', async () => {
      await request(app.getHttpServer())
        .post('/api/suscripciones')
        .set('Authorization', userAuth())
        .send({ productoId })
        .expect(201);

      const res = await request(app.getHttpServer())
        .get('/api/suscripciones')
        .set('Authorization', userAuth())
        .expect(200);
      const arr = res.body.data ?? res.body;
      expect(arr.length).toBe(1);
    });

    it('XOR: producto Y categoría a la vez → 400', async () => {
      await request(app.getHttpServer())
        .post('/api/suscripciones')
        .set('Authorization', userAuth())
        .send({ productoId, categoriaId })
        .expect(400);
    });

    it('XOR: ni producto ni categoría → 400', async () => {
      await request(app.getHttpServer())
        .post('/api/suscripciones')
        .set('Authorization', userAuth())
        .send({})
        .expect(400);
    });
  });

  // ---------------- NOTIFICACIONES ----------------
  describe('Notificaciones', () => {
    it('requiere sesión (anónimo → 401)', async () => {
      await request(app.getHttpServer())
        .get('/api/notificaciones')
        .expect(401);
    });

    it('lista, cuenta no leídas y marca todas como leídas', async () => {
      await request(app.getHttpServer())
        .get('/api/notificaciones')
        .set('Authorization', userAuth())
        .expect(200);

      const count = await request(app.getHttpServer())
        .get('/api/notificaciones/unread-count')
        .set('Authorization', userAuth())
        .expect(200);
      // Devuelve { unread: number }.
      expect(typeof count.body.unread).toBe('number');
      expect(count.body.unread).toBeGreaterThanOrEqual(0);

      await request(app.getHttpServer())
        .patch('/api/notificaciones/leer-todas')
        .set('Authorization', userAuth())
        .expect(200);
    });
  });

  // ---------------- STATS ----------------
  describe('Stats', () => {
    it('GET /admin/stats es admin (user → 403)', async () => {
      await request(app.getHttpServer())
        .get('/api/admin/stats')
        .set('Authorization', userAuth())
        .expect(403);
    });

    it('admin obtiene agregados del dashboard', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/admin/stats')
        .set('Authorization', adminAuth())
        .expect(200);

      expect(res.body.totals).toEqual(
        expect.objectContaining({
          productos: expect.any(Number),
          recetas: expect.any(Number),
          publicaciones: expect.any(Number),
          contactos: expect.any(Number),
        }),
      );
      expect(res.body.publicaciones).toEqual(
        expect.objectContaining({
          pendientes: expect.any(Number),
          aprobadas: expect.any(Number),
          rechazadas: expect.any(Number),
        }),
      );
      expect(Array.isArray(res.body.breakdowns.productosPorCategoria)).toBe(
        true,
      );
    });
  });
});
