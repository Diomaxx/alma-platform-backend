import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './support/test-app';
import { adminAuth, userAuth } from './support/auth';
import { testDb, disconnectTestDb } from './support/db';

/**
 * T4 — Recetas & Menús (contenido editorial con writes anidados transaccionales).
 *
 * Recetas: secciones de ingredientes/preparación unificadas + autores + insumos.
 * Menús: restaurante (match-or-create contacto), tags M:N, courses→platos,
 * creaciones firma (price Decimal). Ambos con lecturas públicas y soft-delete.
 */
const P = '[T4]';

describe('T4 — Recetas & Menús (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    // Cascade limpia autores/secciones/insumos y tags/courses/platos.
    await testDb().receta.deleteMany({ where: { nombre: { startsWith: P } } });
    await testDb().menu.deleteMany({ where: { titulo: { startsWith: P } } });
    await testDb().contacto.deleteMany({ where: { nombre: { startsWith: P } } });
    await app.close();
    await disconnectTestDb();
  });

  // ---------------- RECETAS ----------------
  describe('Recetas', () => {
    const nuevaReceta = () => ({
      nombre: `${P} Sopa de maní ${Date.now()}`,
      categoria: 'salada',
      contexto: 'Plato tradicional',
      autores: 'Autora de Test',
      ingredientes: [
        { seccion: 'Base', items: ['maní', 'papa', 'sal'] },
        { seccion: 'Guarnición', items: ['perejil'] },
      ],
      preparacion: [{ seccion: 'Base', pasos: ['Licuar el maní', 'Hervir'] }],
    });

    it('GET /recetas público paginado', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/recetas')
        .expect(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
    });

    it('POST sin admin → 401/403', async () => {
      await request(app.getHttpServer())
        .post('/api/recetas')
        .send(nuevaReceta())
        .expect(401);
      await request(app.getHttpServer())
        .post('/api/recetas')
        .set('Authorization', userAuth())
        .send(nuevaReceta())
        .expect(403);
    });

    it('POST admin crea receta con secciones y autores', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/recetas')
        .set('Authorization', adminAuth())
        .send(nuevaReceta())
        .expect(201);

      expect(typeof res.body.id).toBe('string');
      expect(res.body.autores).toHaveLength(1);
      expect(res.body.autores[0].nombre).toBe('Autora de Test');
      expect(Array.isArray(res.body.secciones)).toBe(true);
      expect(res.body.secciones.length).toBeGreaterThan(0);

      const row = await testDb().receta.findUnique({
        where: { id: BigInt(res.body.id) },
        include: { secciones: true, autores: true },
      });
      expect(row?.autores.length).toBe(1);
      expect(row?.secciones.length).toBeGreaterThan(0);
    });

    it('PATCH edita y DELETE hace soft-delete', async () => {
      const created = await request(app.getHttpServer())
        .post('/api/recetas')
        .set('Authorization', adminAuth())
        .send(nuevaReceta())
        .expect(201);
      const id = created.body.id;

      const patched = await request(app.getHttpServer())
        .patch(`/api/recetas/${id}`)
        .set('Authorization', adminAuth())
        .send({ contexto: 'Editado T4' })
        .expect(200);
      expect(patched.body.contexto).toBe('Editado T4');

      await request(app.getHttpServer())
        .delete(`/api/recetas/${id}`)
        .set('Authorization', adminAuth())
        .expect(200);
      await request(app.getHttpServer())
        .get(`/api/recetas/${id}`)
        .expect(404);
    });
  });

  // ---------------- MENÚS ----------------
  describe('Menús', () => {
    const nuevoMenu = () => ({
      title: `${P} Menú Degustación ${Date.now()}`,
      restaurant: `${P} Restaurante Test`,
      chef: 'Chef de Test',
      category: 'Degustación',
      summary: 'Un menú de prueba',
      featured: true,
      tags: ['temporada', 'test-tag'],
      starIngredient: 'Tomate',
      courses: [
        {
          title: 'Entradas',
          dishes: [
            { name: 'Causa', description: 'clásica' },
            { name: 'Ceviche' },
          ],
        },
        { title: 'Principales', dishes: [{ name: 'Ají de fideo' }] },
      ],
      signatureCreations: [{ name: 'Creación firma', price: 'Bs. 120' }],
    });

    it('GET /menus público paginado', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/menus')
        .expect(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
    });

    it('POST admin crea menú con restaurante, tags, courses y creaciones', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/menus')
        .set('Authorization', adminAuth())
        .send(nuevoMenu())
        .expect(201);

      expect(typeof res.body.id).toBe('string');
      // Restaurante creado como contacto tipo restaurante.
      expect(res.body.restaurante.nombre).toBe(`${P} Restaurante Test`);
      expect(res.body.restaurante.tipo).toBe('restaurante');
      // Tags M:N.
      expect(res.body.tags.length).toBe(2);
      // Courses → platos.
      expect(res.body.courses).toHaveLength(2);
      const entradas = res.body.courses.find(
        (c: { titulo: string }) => c.titulo === 'Entradas',
      );
      expect(entradas.platos).toHaveLength(2);
    });

    it('POST sin admin → 403', async () => {
      await request(app.getHttpServer())
        .post('/api/menus')
        .set('Authorization', userAuth())
        .send(nuevoMenu())
        .expect(403);
    });

    it('DELETE hace soft-delete', async () => {
      const created = await request(app.getHttpServer())
        .post('/api/menus')
        .set('Authorization', adminAuth())
        .send(nuevoMenu())
        .expect(201);
      const id = created.body.id;

      await request(app.getHttpServer())
        .delete(`/api/menus/${id}`)
        .set('Authorization', adminAuth())
        .expect(200);
      await request(app.getHttpServer())
        .get(`/api/menus/${id}`)
        .expect(404);

      const row = await testDb().menu.findUnique({ where: { id: BigInt(id) } });
      expect(row?.deleted_at).not.toBeNull();
    });
  });
});
