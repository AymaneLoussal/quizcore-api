import type { INestApplication } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { Connection } from 'mongoose';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';

/** Démarre l'application complète sur la base de test, vidée au préalable. */
export async function createTestApp(): Promise<INestApplication<App>> {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = module.createNestApplication<INestApplication<App>>();
  setupApp(app);
  await app.init();

  const connection = app.get<Connection>(getConnectionToken());
  if (!connection.name.endsWith('_test')) {
    await app.close();
    throw new Error(
      `Base « ${connection.name} » refusée : son nom doit finir par _test`,
    );
  }
  for (const model of Object.values(connection.models)) {
    await model.init(); // attend la création des index uniques
    await model.deleteMany({});
  }
  return app;
}
