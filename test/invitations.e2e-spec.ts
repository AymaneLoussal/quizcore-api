import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import { UserRole } from '../src/users/enums/user-role.enum.js';
import { createTestApp } from './create-test-app.js';
import { signUp, type TestUser } from './sign-up.js';

describe('Invitations (e2e)', () => {
  let app: INestApplication<App>;
  let teacher: TestUser;
  let otherTeacher: TestUser;
  let lina: TestUser;
  let adam: TestUser;
  let classId: string;

  const invite = (email: string, from = teacher) =>
    from.send('post', `/classes/${classId}/invitations`, { email });
  const answer = (user: TestUser, id: string, action: 'accept' | 'refuse') =>
    user.send('patch', `/invitations/${id}/${action}`);
  const memberIds = async () => {
    const { body } = await teacher
      .send('get', `/classes/${classId}/members`)
      .expect(200);
    return body.map((member: { id: string }) => member.id);
  };

  beforeAll(async () => {
    app = await createTestApp();
    teacher = await signUp(app, 'Sara', UserRole.TEACHER);
    otherTeacher = await signUp(app, 'Omar', UserRole.TEACHER);
    lina = await signUp(app, 'Lina', UserRole.LEARNER);
    adam = await signUp(app, 'Adam', UserRole.LEARNER);
  });

  // Chaque test part d'une classe neuve.
  beforeEach(async () => {
    const { body } = await teacher
      .send('post', '/classes', { name: 'Web 2A' })
      .expect(201);
    classId = body.id;
  });

  afterAll(() => app?.close());

  it('invite, puis inscrit l’apprenant quand il accepte', async () => {
    const sent = await invite(' LINA@example.com ').expect(201);
    expect(sent.body).toMatchObject({
      status: 'PENDING',
      learner: { id: lina.id },
    });
    expect(await memberIds()).toEqual([]);

    const received = await lina.send('get', '/invitations/me').expect(200);
    expect(received.body[0]).toMatchObject({
      id: sent.body.id,
      status: 'PENDING',
      classroom: { id: classId, name: 'Web 2A', teacherName: 'Sara' },
    });

    const accepted = await answer(lina, sent.body.id, 'accept').expect(200);
    expect(accepted.body).toMatchObject({
      status: 'ACCEPTED',
      respondedAt: expect.any(String),
    });
    expect(await memberIds()).toEqual([lina.id]);
  });

  it('n’inscrit pas après un refus et permet de réinviter', async () => {
    const { body } = await invite(lina.email).expect(201);
    await answer(lina, body.id, 'refuse').expect(200);
    expect(await memberIds()).toEqual([]);

    await invite(lina.email).expect(201);
    const sent = await teacher
      .send('get', `/classes/${classId}/invitations`)
      .expect(200);
    expect(sent.body.map((i: { status: string }) => i.status)).toEqual([
      'PENDING',
      'REFUSED',
    ]);
  });

  it('refuse une seconde invitation en attente et celle d’un membre (409)', async () => {
    const { body } = await invite(lina.email).expect(201);
    await invite(lina.email).expect(409);
    await answer(lina, body.id, 'accept').expect(200);
    await invite(lina.email).expect(409);
  });

  it('ne crée qu’une invitation si deux demandes arrivent en même temps', async () => {
    const results = await Promise.all([invite(lina.email), invite(lina.email)]);
    expect(new Set(results.map((r) => r.status))).toEqual(new Set([201, 409]));
  });

  it('ne traite qu’une réponse si accepter et refuser arrivent en même temps', async () => {
    const { body } = await invite(lina.email).expect(201);
    const [accept, refuse] = await Promise.all([
      answer(lina, body.id, 'accept'),
      answer(lina, body.id, 'refuse'),
    ]);
    expect(new Set([accept.status, refuse.status])).toEqual(
      new Set([200, 409]),
    );
    expect(await memberIds()).toEqual(accept.status === 200 ? [lina.id] : []);
  });

  it('refuse un e-mail inconnu ou celui d’un formateur (404)', async () => {
    await invite('inconnu@example.com').expect(404);
    await invite(otherTeacher.email).expect(404);
  });

  it('réserve la réponse au destinataire (403)', async () => {
    const { body } = await invite(lina.email).expect(201);
    for (const action of ['accept', 'refuse'] as const) {
      await answer(adam, body.id, action).expect(403);
      await answer(teacher, body.id, action).expect(403);
    }
    expect(await memberIds()).toEqual([]);
    // La demande est restée en attente : Lina peut encore répondre.
    await answer(lina, body.id, 'accept').expect(200);
    const { body: received } = await adam
      .send('get', '/invitations/me')
      .expect(200);
    expect(received).toEqual([]);
  });

  it('réserve l’envoi et la liste au propriétaire (403)', async () => {
    await invite(lina.email, otherTeacher).expect(403);
    await invite(lina.email, adam).expect(403);
    await otherTeacher
      .send('get', `/classes/${classId}/invitations`)
      .expect(403);
    await adam.send('get', `/classes/${classId}/invitations`).expect(403);
    await teacher.send('get', '/invitations/me').expect(403);
  });

  it('répond 404 pour une invitation inexistante', async () => {
    await answer(lina, '0123456789abcdef01234567', 'accept').expect(404);
  });
});
