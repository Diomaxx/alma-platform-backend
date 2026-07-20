import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './support/test-app';

/**
 * T2 — Catálogos (solo lectura, públicos).
 *
 * Alimentan selects/filtros del front. Se valida que responden sin token,
 * traen datos del seed y respetan el orden declarado (`orden` asc).
 */
describe('T2 — Catálogos (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  const ordenables = [
    'categorias-producto',
    'usos-gastronomicos',
    'categorias-menu',
    'tags',
    'usos-perfil',
  ];

  it.each(ordenables)(
    'GET /catalogos/%s es público, trae datos y viene ordenado por `orden`',
    async (recurso) => {
      const res = await request(app.getHttpServer())
        .get(`/api/catalogos/${recurso}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);

      const ordenes = res.body.map((r: { orden: number }) => r.orden);
      const ordenadas = [...ordenes].sort((a, b) => a - b);
      expect(ordenes).toEqual(ordenadas);

      // Solo activos.
      expect(
        res.body.every((r: { activo?: boolean }) => r.activo !== false),
      ).toBe(true);
    },
  );

  it('GET /catalogos/ubicaciones es público y viene ordenado por nombre', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/catalogos/ubicaciones')
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);

    const nombres = res.body.map((r: { nombre: string }) => r.nombre);
    const ordenados = [...nombres].sort((a, b) => a.localeCompare(b));
    expect(nombres).toEqual(ordenados);
  });

  it('cantidades mínimas del seed (piso, no exacto: la DB es compartida entre suites)', async () => {
    const categorias = await request(app.getHttpServer()).get(
      '/api/catalogos/categorias-producto',
    );
    // 6 base + las que crean los productos del seed (match-or-create).
    expect(categorias.body.length).toBeGreaterThanOrEqual(6);

    const usos = await request(app.getHttpServer()).get(
      '/api/catalogos/usos-gastronomicos',
    );
    expect(usos.body.length).toBeGreaterThanOrEqual(52);
  });
});
