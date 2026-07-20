import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './support/test-app';
import { authAs, userAuth, TestIdentity } from './support/auth';
import { testDb, disconnectTestDb } from './support/db';

/**
 * T1 — Auth & Users.
 *
 * Cubre el primer flujo vertical: identidad + registro de perfil desde los
 * wizards. Lo importante es que `POST /auth/register` reparte un solo payload
 * a users + contacto + (producer|gastronomic)_profile + user_usos_perfil, con
 * match-or-create de ubicación/usos, y que reenviar es idempotente.
 */
const PRODUCTOR: TestIdentity = {
  id: '00000000-0000-0000-0000-0000000000a1',
  email: 'productor.t1@alma.test',
};
const GASTRO: TestIdentity = {
  id: '00000000-0000-0000-0000-0000000000a2',
  email: 'gastro.t1@alma.test',
};

describe('T1 — Auth & Users (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    await disconnectTestDb();
  });

  describe('POST /auth/register (productor)', () => {
    const body = {
      perfil: 'productor',
      nombre: 'Finca La Esperanza',
      actorType: 'productor_individual',
      contactName: 'María Productora',
      telefono: '77712345',
      ubicacion: 'Comarapa',
      comunidad: 'Valle Alto',
      mensaje: 'Produzco hortalizas de altura',
      productos: ['tomate', 'papa'],
      usos: ['Cultivo', 'Cosecha'],
      autorizaciones: { truth: true, editorial: true, shareContact: true },
    };

    it('sin token → 401', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(body)
        .expect(401);
    });

    it('crea perfil productor y reparte a todas las tablas', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .set('Authorization', authAs(PRODUCTOR))
        .send(body)
        .expect(201);

      const user = res.body.user;
      expect(user.id).toBe(PRODUCTOR.id);
      expect(user.nombre).toBe('María Productora');
      expect(user.acepta_veracidad).toBe(true);
      expect(user.acepta_editorial).toBe(true);
      expect(user.compartir_contacto).toBe(true);

      // Contacto creado y vinculado, con ubicación resuelta (match-or-create).
      expect(user.contacto).toBeTruthy();
      expect(user.contacto.tipo).toBe('productor');
      expect(user.contacto.nombre).toBe('Finca La Esperanza');
      expect(user.contacto.ubicacion?.nombre).toBe('Comarapa');

      // Perfil de productor.
      expect(user.producer_profile).toBeTruthy();
      expect(user.producer_profile.contact_name).toBe('María Productora');
      expect(user.producer_profile.selected_product_keys).toEqual([
        'tomate',
        'papa',
      ]);

      // Usos de perfil vinculados.
      const usos = (user.usos_perfil ?? []).map(
        (u: { uso: { nombre: string } }) => u.uso.nombre,
      );
      expect(usos).toEqual(expect.arrayContaining(['Cultivo', 'Cosecha']));
      expect(user.gastronomic_profile).toBeNull();
    });

    it('reenviar es idempotente (no duplica contacto ni perfil)', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .set('Authorization', authAs(PRODUCTOR))
        .send({ ...body, mensaje: 'Actualizado' })
        .expect(201);

      const contactos = await testDb().contacto.count({
        where: { email: PRODUCTOR.email },
      });
      expect(contactos).toBe(1);

      const perfiles = await testDb().producerProfile.count({
        where: { user_id: PRODUCTOR.id },
      });
      expect(perfiles).toBe(1);
    });
  });

  describe('POST /auth/register (gastronómico)', () => {
    const body = {
      perfil: 'gastronomico',
      nombre: 'Restaurante Gustu',
      actorType: 'restaurante',
      contactName: 'Chef Ana',
      organizacion: 'Gustu',
      ubicacion: 'La Paz',
      cocina: ['boliviana', 'contemporánea'],
      categorias: ['carnes', 'vegetales'],
      comunicacion: ['whatsapp'],
      alertas: ['temporada'],
    };

    it('crea perfil gastronómico', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .set('Authorization', authAs(GASTRO))
        .send(body)
        .expect(201);

      const user = res.body.user;
      expect(user.gastronomic_profile).toBeTruthy();
      expect(user.gastronomic_profile.restaurant_name).toBe('Gustu');
      expect(user.gastronomic_profile.city).toBe('La Paz');
      expect(user.gastronomic_profile.cuisine_types).toEqual([
        'boliviana',
        'contemporánea',
      ]);
      expect(user.contacto.tipo).toBe('restaurante');
      expect(user.producer_profile).toBeNull();
    });
  });

  describe('GET /auth/me', () => {
    it('devuelve el usuario enriquecido con perfil y contacto', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', authAs(PRODUCTOR))
        .expect(200);

      expect(res.body.user.id).toBe(PRODUCTOR.id);
      expect(res.body.user.producer_profile).toBeTruthy();
      expect(res.body.user.contacto).toBeTruthy();
    });
  });

  describe('PATCH /users/me', () => {
    it('actualiza campos del perfil propio', async () => {
      const res = await request(app.getHttpServer())
        .patch('/api/users/me')
        .set('Authorization', authAs(PRODUCTOR))
        .send({ nombre: 'María P. (editado)', aceptaEditorial: false })
        .expect(200);

      expect(res.body.user.nombre).toBe('María P. (editado)');
      expect(res.body.user.acepta_editorial).toBe(false);

      const row = await testDb().user.findUnique({
        where: { id: PRODUCTOR.id },
      });
      expect(row?.nombre).toBe('María P. (editado)');
    });

    it('sin token → 401', async () => {
      await request(app.getHttpServer())
        .patch('/api/users/me')
        .send({ nombre: 'x' })
        .expect(401);
    });
  });

  describe('Validación (ValidationPipe estricto)', () => {
    it('campo desconocido → 400 (forbidNonWhitelisted)', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .set('Authorization', userAuth())
        .send({ perfil: 'productor', nombre: 'x', actorType: 'y', contactName: 'z', campoInventado: true })
        .expect(400);
    });

    it('perfil inválido → 400', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .set('Authorization', userAuth())
        .send({ perfil: 'otro', nombre: 'x', actorType: 'y', contactName: 'z' })
        .expect(400);
    });
  });
});
