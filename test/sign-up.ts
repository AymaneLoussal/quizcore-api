import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { UserRole } from '../src/users/enums/user-role.enum.js';

export interface TestUser {
  id: string;
  email: string;
  /** Envoie une requête avec le jeton de cet utilisateur. */
  send: (
    method: 'get' | 'post' | 'patch' | 'delete',
    path: string,
    body?: object,
  ) => request.Test;
}

/** Inscrit puis connecte un utilisateur de test. */
export async function signUp(
  app: INestApplication<App>,
  name: string,
  role: UserRole,
): Promise<TestUser> {
  const server = app.getHttpServer();
  const email = `${name.toLowerCase()}@example.com`;
  const password = 'motdepasse123';
  await request(server)
    .post('/auth/register')
    .send({ name, email, password, role })
    .expect(201);
  const { body } = await request(server)
    .post('/auth/login')
    .send({ email, password })
    .expect(200);

  return {
    id: body.user.id,
    email,
    send: (method, path, data) =>
      request(server)
        [method](path)
        .set('Authorization', `Bearer ${body.accessToken}`)
        .send(data),
  };
}
