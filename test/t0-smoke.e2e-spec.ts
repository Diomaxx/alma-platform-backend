import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './support/test-app';
import { adminAuth, userAuth, ADMIN, USER } from './support/auth';
import { testDb, disconnectTestDb } from './support/db';

/**
 * T0 — Smoke del harness de testing.
 *
 * No prueba lógica de dominio: valida que la infraestructura funciona
 * (app levanta con config real, DB migrada+seedeada, auth fake, roles,
 * bootstrap admin, sincronización de usuarios). Si esto pasa, las suites
 * por módulo (T1+) se apoyan sobre base firme.
 */
describe('T0 — Harness smoke (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    await disconnectTestDb();
  });

  it('raíz pública responde', async () => {
    await request(app.getHttpServer())
      .get('/api')
      .expect(200)
      .expect({ name: 'alma-platform-backend', status: 'running' });
  });

  it('ruta protegida sin token → 401', async () => {
    await request(app.getHttpServer()).get('/api/auth/me').expect(401);
  });

  it('token inválido → 401', async () => {
    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', 'Bearer no-es-base64-valido-{}')
      .expect(401);
  });

  it('usuario autenticado se sincroniza en la tabla users (rol user)', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', userAuth())
      .expect(200);

    expect(res.body.user).toBeTruthy();
    expect(res.body.user.id).toBe(USER.id);
    expect(res.body.user.email).toBe(USER.email);
    expect(res.body.user.role).toBe('user');

    const row = await testDb().user.findUnique({ where: { id: USER.id } });
    expect(row?.role).toBe('user');
  });

  it('email en ADMIN_EMAILS se promueve a admin (bootstrap)', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', adminAuth())
      .expect(200);

    expect(res.body.user.id).toBe(ADMIN.id);
    expect(res.body.user.role).toBe('admin');
  });

  it('catálogo público responde con datos del seed', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/catalogos/categorias-producto')
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('RolesGuard: ruta admin con rol user → 403', async () => {
    await request(app.getHttpServer())
      .get('/api/actividad')
      .set('Authorization', userAuth())
      .expect(403);
  });

  it('RolesGuard: ruta admin con rol admin → 200', async () => {
    await request(app.getHttpServer())
      .get('/api/actividad')
      .set('Authorization', adminAuth())
      .expect(200);
  });
});
