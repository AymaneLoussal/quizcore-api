import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '../src/seed/demo-data.js';
import { seedDemo } from '../src/seed/seed-demo.js';
import { UserRole } from '../src/users/enums/user-role.enum.js';
import { createTestApp } from './create-test-app.js';
import { signUp } from './sign-up.js';

describe('Données de démonstration (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
    await seedDemo(app);
  });

  afterAll(() => app?.close());

  const logIn = async ({ email }: { email: string }) => {
    const { body } = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: DEMO_PASSWORD })
      .expect(200);
    return async (path: string) => {
      const response = await request(app.getHttpServer())
        .get(path)
        .set('Authorization', `Bearer ${body.accessToken}`)
        .expect(200);
      return response.body;
    };
  };

  const expectInitialState = async () => {
    const sara = await logIn(DEMO_ACCOUNTS.sara);
    const classes = await sara('/classes');
    expect(classes).toHaveLength(1);

    const invitations = await sara(`/classes/${classes[0].id}/invitations`);
    expect(invitations.map((i: { status: string }) => i.status).sort()).toEqual(
      ['ACCEPTED', 'PENDING', 'REFUSED'],
    );

    const quizzes = await sara(`/classes/${classes[0].id}/quizzes`);
    expect(quizzes.map((q: { status: string }) => q.status).sort()).toEqual([
      'DRAFT',
      'PUBLISHED',
    ]);

    const lina = await logIn(DEMO_ACCOUNTS.lina);
    const attempts = await lina('/attempts/me');
    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({
      status: 'PENDING_REVIEW',
      maxPoints: 10,
    });
  };

  it('crée deux rôles, une classe, des invitations et un quiz mixte', async () => {
    await expectInitialState();
  });

  it('peut être relancée sans doublon et sans toucher aux autres comptes', async () => {
    const other = await signUp(app, 'Omar', UserRole.TEACHER);
    await other.send('post', '/classes', { name: 'Autre classe' }).expect(201);

    await seedDemo(app);

    await expectInitialState();
    const { body } = await other.send('get', '/classes').expect(200);
    expect(body).toHaveLength(1);
  });
});
