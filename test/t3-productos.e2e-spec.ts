import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './support/test-app';
import { adminAuth, userAuth } from './support/auth';
import { testDb, disconnectTestDb } from './support/db';

/**
 * T3 — Productos (define el patrón CRUD del dominio).
 *
 * Lecturas públicas (list paginado + detalle por id/slug), mutaciones admin
 * (401/403/201), writes anidados (calendario/propiedades/usos con
 * match-or-create de catálogo), soft-delete y serialización de BigInt→string.
 *
 * Los productos creados se etiquetan con prefijo `[T3]` y se limpian en
 * afterAll (delete cascada) para que las re-corridas sean deterministas.
 */
const PREFIJO = '[T3]';

describe('T3 — Productos (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await testDb().producto.deleteMany({
      where: { nombre: { startsWith: PREFIJO } },
    });
    await app.close();
    await disconnectTestDb();
  });

  const nuevoProducto = () => ({
    nombre: `${PREFIJO} Rábano ${Date.now()}`,
    nombreCientifico: 'Raphanus sativus',
    categoria: 'Hortalizas de test',
    descripcion: 'Rábano de prueba',
    esencia: 'Picante y fresco',
    propiedades: ['Rico en vitamina C', 'Bajo en calorías'],
    usosGastronomicos: ['Ensaladas', 'Encurtidos'],
    calendario: [
      { mes: 6, estado: 'en_temporada' },
      { mes: 7, estado: 'ultimos_dias' },
    ],
  });

  describe('Lecturas públicas', () => {
    it('GET /productos sin token → 200 paginado', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/productos')
        .expect(200);

      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(res.body.meta).toEqual(
        expect.objectContaining({
          page: 1,
          limit: 20,
          total: expect.any(Number),
          totalPages: expect.any(Number),
        }),
      );
    });

    it('respeta page/limit', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/productos?page=1&limit=3')
        .expect(200);
      expect(res.body.data.length).toBeLessThanOrEqual(3);
      expect(res.body.meta.limit).toBe(3);
    });

    it('filtra por search', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/productos?search=zzzznoexiste')
        .expect(200);
      expect(res.body.data.length).toBe(0);
      expect(res.body.meta.total).toBe(0);
    });

    it('GET /productos/:slug de un producto del seed', async () => {
      const list = await request(app.getHttpServer()).get(
        '/api/productos?limit=1',
      );
      const slug = list.body.data[0].slug;
      const res = await request(app.getHttpServer())
        .get(`/api/productos/${slug}`)
        .expect(200);
      expect(res.body.slug).toBe(slug);
      // BigInt serializado como string.
      expect(typeof res.body.id).toBe('string');
    });

    it('GET /productos/:id inexistente → 404', async () => {
      await request(app.getHttpServer())
        .get('/api/productos/99999999')
        .expect(404);
    });
  });

  describe('Autorización de mutaciones', () => {
    it('POST sin token → 401', async () => {
      await request(app.getHttpServer())
        .post('/api/productos')
        .send(nuevoProducto())
        .expect(401);
    });

    it('POST como user (no admin) → 403', async () => {
      await request(app.getHttpServer())
        .post('/api/productos')
        .set('Authorization', userAuth())
        .send(nuevoProducto())
        .expect(403);
    });
  });

  describe('CRUD admin', () => {
    it('POST crea producto con anidados y devuelve detalle', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/productos')
        .set('Authorization', adminAuth())
        .send(nuevoProducto())
        .expect(201);

      expect(typeof res.body.id).toBe('string');
      expect(res.body.slug).toContain('rabano');
      expect(res.body.categoria.nombre).toBe('Hortalizas de test');
      expect(res.body.propiedades).toHaveLength(2);
      expect(res.body.calendario).toHaveLength(2);
      expect(res.body.usos_gastronomicos).toHaveLength(2);

      // Persistido en DB.
      const row = await testDb().producto.findUnique({
        where: { id: BigInt(res.body.id) },
        include: { calendario: true, propiedades: true },
      });
      expect(row?.calendario).toHaveLength(2);
      expect(row?.propiedades).toHaveLength(2);
    });

    it('PATCH edita y reemplaza colecciones anidadas', async () => {
      const created = await request(app.getHttpServer())
        .post('/api/productos')
        .set('Authorization', adminAuth())
        .send(nuevoProducto())
        .expect(201);

      const res = await request(app.getHttpServer())
        .patch(`/api/productos/${created.body.id}`)
        .set('Authorization', adminAuth())
        .send({
          descripcion: 'Editado',
          propiedades: ['Única propiedad'],
          calendario: [{ mes: 1, estado: 'comienza' }],
        })
        .expect(200);

      expect(res.body.descripcion).toBe('Editado');
      expect(res.body.propiedades).toHaveLength(1);
      expect(res.body.calendario).toHaveLength(1);
      expect(res.body.calendario[0].mes).toBe(1);
    });

    it('DELETE hace soft-delete (desaparece de lecturas públicas)', async () => {
      const created = await request(app.getHttpServer())
        .post('/api/productos')
        .set('Authorization', adminAuth())
        .send(nuevoProducto())
        .expect(201);
      const id = created.body.id;

      await request(app.getHttpServer())
        .delete(`/api/productos/${id}`)
        .set('Authorization', adminAuth())
        .expect(200);

      // Ya no visible públicamente.
      await request(app.getHttpServer())
        .get(`/api/productos/${id}`)
        .expect(404);

      // Pero la fila sigue en DB con deleted_at (soft delete).
      const row = await testDb().producto.findUnique({
        where: { id: BigInt(id) },
      });
      expect(row).toBeTruthy();
      expect(row?.deleted_at).not.toBeNull();
    });
  });
});
