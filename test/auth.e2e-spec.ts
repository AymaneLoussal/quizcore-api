import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { createTestApp } from './create-test-app.js';

const teacher = {
  name: 'Sara Alami',
  email: 'sara@example.com',
  password: 'motdepasse123',
  role: 'TEACHER',
};

describe('Comptes (e2e)', () => {
  let app: INestApplication<App>;

  const post = (path: string, body: object) =>
    request(app.getHttpServer()).post(path).send(body);

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(() => app?.close());

  it('inscrit un formateur, normalise son e-mail et cache le mot de passe', async () => {
    const { body } = await post('/auth/register', {
      ...teacher,
      email: '  Sara@Example.COM ',
    }).expect(201);

    expect(Object.keys(body).sort()).toEqual([
      'createdAt',
      'email',
      'id',
      'name',
      'role',
    ]);
    expect(body).toMatchObject({
      name: teacher.name,
      email: teacher.email,
      role: 'TEACHER',
    });
  });

  it('répond 409 si l’e-mail existe déjà, même avec une autre casse', () =>
    post('/auth/register', { ...teacher, email: 'SARA@example.com' }).expect(
      409,
    ));

  it.each([
    ['un e-mail invalide', { email: 'sara' }],
    ['un mot de passe trop court', { password: '1234567' }],
    ['un rôle inconnu', { role: 'ADMIN' }],
    ['un nom vide', { name: '   ' }],
    ['un champ inconnu', { isAdmin: true }],
  ])('répond 400 pour %s', async (_cas, champ) => {
    await post('/auth/register', {
      ...teacher,
      email: 'autre@example.com',
      ...champ,
    }).expect(400);
  });

  it('connecte puis renvoie le profil avec le jeton', async () => {
    const { email, password } = teacher;
    const { body } = await post('/auth/login', { email, password }).expect(200);
    expect(body.user).not.toHaveProperty('passwordHash');

    const me = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${body.accessToken}`)
      .expect(200);
    expect(me.body).toEqual(body.user);
  });

  it('donne la même réponse 401 pour un mauvais mot de passe et un e-mail inconnu', async () => {
    const wrong = await post('/auth/login', {
      email: teacher.email,
      password: 'faux',
    }).expect(401);
    const unknown = await post('/auth/login', {
      email: 'inconnu@example.com',
      password: 'faux',
    }).expect(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('répond 401 au profil sans jeton', () =>
    request(app.getHttpServer()).get('/auth/me').expect(401));
});
