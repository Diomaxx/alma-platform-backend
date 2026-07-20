import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './support/test-app';
import { ADMIN, adminAuth, USER, userAuth } from './support/auth';
import { testDb, disconnectTestDb } from './support/db';

/**
 * T5 — Comunidad: Publicaciones, Intercambios, Contactos.
 *
 * Publicaciones: listado admin (board de moderación), detalle público, y el
 * flujo de moderación PATCH /:id/estado que registra revisor + fecha.
 * Intercambios: marketplace público + creación autenticada (no admin) con
 * mapper de rango→precio y autoría del usuario. Contactos: CRUD 100% admin.
 */
const P = '[T5]';

describe('T5 — Comunidad (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await testDb().publicacion.deleteMany({
      where: { titulo: { startsWith: P } },
    });
    await testDb().intercambio.deleteMany({
      where: { titulo: { startsWith: P } },
    });
    await testDb().contacto.deleteMany({ where: { nombre: { startsWith: P } } });
    await app.close();
    await disconnectTestDb();
  });

  // ---------------- PUBLICACIONES ----------------
  describe('Publicaciones', () => {
    let productoNombre: string;

    beforeAll(async () => {
      const list = await request(app.getHttpServer()).get(
        '/api/productos?limit=1',
      );
      productoNombre = list.body.data[0].nombre;
    });

    const nuevaPublicacion = () => ({
      titulo: `${P} Tomates en temporada ${Date.now()}`,
      descripcion: 'Cosecha fresca',
      tipo: 'Frutos',
      producto: productoNombre,
      autor: `${P} Autor Publicación`,
      ubicacion: 'Comarapa',
      ciclos: [{ inicio: 'Ene', fin: 'Mar' }],
    });

    it('GET /publicaciones es admin (user → 403)', async () => {
      await request(app.getHttpServer())
        .get('/api/publicaciones')
        .set('Authorization', userAuth())
        .expect(403);
    });

    it('GET /publicaciones admin → paginado', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/publicaciones')
        .set('Authorization', adminAuth())
        .expect(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('POST admin crea publicación (estado pendiente)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/publicaciones')
        .set('Authorization', adminAuth())
        .send(nuevaPublicacion())
        .expect(201);
      expect(typeof res.body.id).toBe('string');
      expect(res.body.estado).toBe('pendiente');
    });

    it('moderación: PATCH /:id/estado aprueba y registra revisor + fecha', async () => {
      const created = await request(app.getHttpServer())
        .post('/api/publicaciones')
        .set('Authorization', adminAuth())
        .send(nuevaPublicacion())
        .expect(201);
      const id = created.body.id;

      const res = await request(app.getHttpServer())
        .patch(`/api/publicaciones/${id}/estado`)
        .set('Authorization', adminAuth())
        .send({ estado: 'aprobado' })
        .expect(200);
      expect(res.body.estado).toBe('aprobado');

      const row = await testDb().publicacion.findUnique({
        where: { id: BigInt(id) },
      });
      expect(row?.revisado_por).toBe(ADMIN.id);
      expect(row?.fecha_revision).not.toBeNull();
    });

    it('detalle público de una publicación', async () => {
      const created = await request(app.getHttpServer())
        .post('/api/publicaciones')
        .set('Authorization', adminAuth())
        .send(nuevaPublicacion())
        .expect(201);
      await request(app.getHttpServer())
        .get(`/api/publicaciones/${created.body.id}`)
        .expect(200);
    });
  });

  // ---------------- INTERCAMBIOS ----------------
  describe('Intercambios', () => {
    const nuevoIntercambio = () => ({
      titulo: `${P} Oferta de miel ${Date.now()}`,
      tipo: 'RAW_MATERIAL',
      estado: 'Disponible',
      rango: 'Bs. 350 - 420 / Lote',
      productor: `${P} Apiario Test`,
      ubicacion: 'Comarapa',
      categoria: 'Aceites',
      raw: { origen: 'formulario-test' },
    });

    it('GET /intercambios público paginado', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/intercambios')
        .expect(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
    });

    it('POST requiere sesión (anónimo → 401)', async () => {
      await request(app.getHttpServer())
        .post('/api/intercambios')
        .send(nuevoIntercambio())
        .expect(401);
    });

    it('POST como usuario autenticado (no admin) crea la oferta', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/intercambios')
        .set('Authorization', userAuth())
        .send(nuevoIntercambio())
        .expect(201);

      const id = res.body.id;
      expect(typeof id).toBe('string');

      const row = await testDb().intercambio.findUnique({
        where: { id: BigInt(id) },
      });
      // Autoría del usuario autenticado (no del body).
      expect(row?.creado_por_user_id).toBe(USER.id);
      // Contacto obligatorio resuelto (match-or-create).
      expect(row?.contacto_id).toBeTruthy();
      // Mapper de rango → precios.
      expect(Number(row?.precio_min)).toBe(350);
      expect(Number(row?.precio_max)).toBe(420);
      // raw_payload preservado.
      expect(row?.raw_payload).toMatchObject({ origen: 'formulario-test' });
    });

    it('PATCH/DELETE son admin (user → 403)', async () => {
      const created = await request(app.getHttpServer())
        .post('/api/intercambios')
        .set('Authorization', userAuth())
        .send(nuevoIntercambio())
        .expect(201);
      await request(app.getHttpServer())
        .patch(`/api/intercambios/${created.body.id}`)
        .set('Authorization', userAuth())
        .send({ titulo: `${P} editar` })
        .expect(403);
      await request(app.getHttpServer())
        .delete(`/api/intercambios/${created.body.id}`)
        .set('Authorization', adminAuth())
        .expect(200);
    });
  });

  // ---------------- CONTACTOS ----------------
  describe('Contactos', () => {
    const nuevoContacto = () => ({
      nombre: `${P} Contacto ${Date.now()}`,
      tipo: 'productor',
      organizacion: 'Org Test',
      email: 'contacto.t5@alma.test',
      telefono: '77700000',
      ubicacion: 'Comarapa',
    });

    it('CRUD es 100% admin (user → 403 en list)', async () => {
      await request(app.getHttpServer())
        .get('/api/contactos')
        .set('Authorization', userAuth())
        .expect(403);
    });

    it('admin: crea, lista, edita y borra', async () => {
      const created = await request(app.getHttpServer())
        .post('/api/contactos')
        .set('Authorization', adminAuth())
        .send(nuevoContacto())
        .expect(201);
      const id = created.body.id;
      expect(created.body.tipo).toBe('productor');

      await request(app.getHttpServer())
        .get('/api/contactos')
        .set('Authorization', adminAuth())
        .expect(200);

      const patched = await request(app.getHttpServer())
        .patch(`/api/contactos/${id}`)
        .set('Authorization', adminAuth())
        .send({ organizacion: 'Org Editada' })
        .expect(200);
      expect(patched.body.organizacion).toBe('Org Editada');

      await request(app.getHttpServer())
        .delete(`/api/contactos/${id}`)
        .set('Authorization', adminAuth())
        .expect(200);
    });
  });
});
