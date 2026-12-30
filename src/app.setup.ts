import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { DuplicateKeyFilter } from './common/filters/duplicate-key.filter.js';

/** Réglages partagés par main.ts et les tests de bout en bout. */
export function setupApp(app: INestApplication): void {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // ignore les champs absents du DTO…
      forbidNonWhitelisted: true, // …et répond 400 s'il y en a
      transform: true, // convertit le JSON en instances de DTO
    }),
  );
  app.useGlobalFilters(
    new DuplicateKeyFilter(app.get(HttpAdapterHost).httpAdapter),
  );

  const config = new DocumentBuilder()
    .setTitle('QuizCore API')
    .setDescription(
      'Gestion des classes, des quiz, des tentatives et des corrections. ' +
        'Pour s’identifier : POST /auth/login, puis coller accessToken dans Authorize.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup(
    'docs',
    app,
    () => SwaggerModule.createDocument(app, config),
    {
      swaggerOptions: { persistAuthorization: true }, // garde le jeton après un rechargement
    },
  );
}
