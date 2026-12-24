import type { INestApplication } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { Membership } from '../src/classes/schemas/membership.schema.js';
import { UserRole } from '../src/users/enums/user-role.enum.js';
import { createTestApp } from './create-test-app.js';
import { signUp, type TestUser } from './sign-up.js';

describe('Classes (e2e)', () => {
  let app: INestApplication<App>;
  let teacher: TestUser;
  let otherTeacher: TestUser;
  let member: TestUser;
  let outsider: TestUser;
  let classId: string;

  beforeAll(async () => {
    app = await createTestApp();
    teacher = await signUp(app, 'Sara', UserRole.TEACHER);
    otherTeacher = await signUp(app, 'Omar', UserRole.TEACHER);
    member = await signUp(app, 'Lina', UserRole.LEARNER);
    outsider = await signUp(app, 'Adam', UserRole.LEARNER);

    const { body } = await teacher
      .send('post', '/classes', { name: ' Web 2A ', description: 'Matin' })
      .expect(201);
    classId = body.id;

    // Les invitations n'existent pas encore : l'inscription est créée directement.
    await app
      .get<Model<Membership>>(getModelToken(Membership.name))
      .create({ classId, learnerId: member.id });
  });

  afterAll(() => app?.close());

  it('crée une classe avec un code et son propriétaire', async () => {
    const { body } = await teacher
      .send('get', `/classes/${classId}`)
      .expect(200);
    expect(body).toMatchObject({
      name: 'Web 2A',
      description: 'Matin',
      teacherId: teacher.id,
    });
    expect(body.code).toMatch(/^[A-Z2-9]{6}$/);
  });

  it.each([
    ['un nom absent', {}],
    ['un nom vide', { name: '  ' }],
    ['un code imposé', { name: 'Web', code: 'AAAAAA' }],
    ['un propriétaire imposé', { name: 'Web', teacherId: 'x' }],
  ])('refuse la création avec %s (400)', async (_cas, body) => {
    await teacher.send('post', '/classes', body).expect(400);
  });

  it('refuse la création à un apprenant (403) et sans jeton (401)', async () => {
    await member.send('post', '/classes', { name: 'Web' }).expect(403);
    await request(app.getHttpServer())
      .post('/classes')
      .send({ name: 'Web' })
      .expect(401);
  });

  it('liste seulement les classes créées ou rejointes', async () => {
    const ids = async (user: TestUser) =>
      (await user.send('get', '/classes').expect(200)).body.map(
        (c: { id: string }) => c.id,
      );
    expect(await ids(teacher)).toEqual([classId]);
    expect(await ids(member)).toEqual([classId]);
    expect(await ids(otherTeacher)).toEqual([]);
    expect(await ids(outsider)).toEqual([]);
  });

  it('ouvre le détail au membre, pas aux autres (403)', async () => {
    await member.send('get', `/classes/${classId}`).expect(200);
    await outsider.send('get', `/classes/${classId}`).expect(403);
    await otherTeacher.send('get', `/classes/${classId}`).expect(403);
  });

  it('modifie seulement les champs envoyés', async () => {
    const { body } = await teacher
      .send('patch', `/classes/${classId}`, { name: 'Web 2B' })
      .expect(200);
    expect(body).toMatchObject({ name: 'Web 2B', description: 'Matin' });
  });

  it('refuse une modification invalide (400) ou par un autre (403)', async () => {
    await teacher
      .send('patch', `/classes/${classId}`, { name: null })
      .expect(400);
    await otherTeacher
      .send('patch', `/classes/${classId}`, { name: 'Pris' })
      .expect(403);
    await member
      .send('patch', `/classes/${classId}`, { name: 'Pris' })
      .expect(403);
  });

  it('montre les membres au propriétaire seulement', async () => {
    const { body } = await teacher
      .send('get', `/classes/${classId}/members`)
      .expect(200);
    expect(body).toEqual([
      {
        id: member.id,
        name: 'Lina',
        email: member.email,
        joinedAt: expect.any(String),
      },
    ]);
    await otherTeacher.send('get', `/classes/${classId}/members`).expect(403);
    await member.send('get', `/classes/${classId}/members`).expect(403);
  });

  it('répond 404 pour une classe inexistante et 400 pour un identifiant mal formé', async () => {
    await teacher.send('get', '/classes/0123456789abcdef01234567').expect(404);
    await teacher.send('get', '/classes/abc').expect(400);
  });
});
