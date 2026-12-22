import { Controller, Get, type INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { UserRole } from '../../users/enums/user-role.enum.js';
import { CurrentUser } from '../decorators/current-user.decorator.js';
import { Public } from '../decorators/public.decorator.js';
import { Roles } from '../decorators/roles.decorator.js';
import type { AuthenticatedUser } from '../interfaces/authenticated-user.interface.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { RolesGuard } from './roles.guard.js';

@Controller()
class ProbeController {
  @Public()
  @Get('public')
  open() {
    return 'ok';
  }

  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser) {
    return user;
  }

  @Roles(UserRole.TEACHER)
  @Get('teacher')
  teacher() {
    return 'ok';
  }
}

describe('Guards globaux', () => {
  let app: INestApplication<App>;
  let jwt: JwtService;

  const get = (path: string, token?: string) => {
    const call = request(app.getHttpServer()).get(path);
    return token ? call.set('Authorization', `Bearer ${token}`) : call;
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [JwtModule.register({ secret: 'secret-de-test' })],
      controllers: [ProbeController],
      providers: [
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
      ],
    }).compile();
    app = module.createNestApplication();
    jwt = module.get(JwtService);
    await app.init();
  });

  afterAll(() => app.close());

  it('laisse passer une route publique sans jeton', () =>
    get('/public').expect(200));

  it('répond 401 sans jeton', () => get('/me').expect(401));

  it('répond 401 avec un jeton signé par un autre secret', () =>
    get('/me', jwt.sign({ sub: '1' }, { secret: 'autre' })).expect(401));

  it('répond 401 avec un jeton expiré', () =>
    get('/me', jwt.sign({ sub: '1' }, { expiresIn: -1 })).expect(401));

  it("fournit l'utilisateur du jeton", () =>
    get('/me', jwt.sign({ sub: '1', role: UserRole.LEARNER })).expect(200, {
      id: '1',
      role: UserRole.LEARNER,
    }));

  it('répond 403 avec le mauvais rôle', () =>
    get('/teacher', jwt.sign({ sub: '1', role: UserRole.LEARNER })).expect(
      403,
    ));

  it('accepte le bon rôle', () =>
    get('/teacher', jwt.sign({ sub: '1', role: UserRole.TEACHER })).expect(
      200,
    ));
});
