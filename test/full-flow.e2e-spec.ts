import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import { DEMO_QUESTIONS } from '../src/seed/demo-data.js';
import { UserRole } from '../src/users/enums/user-role.enum.js';
import { createTestApp } from './create-test-app.js';
import { signUp } from './sign-up.js';

/** Le parcours de démonstration du brief, étape par étape, par l'API seulement. */
describe('Parcours complet (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(() => app?.close());

  it('va de l’inscription au résultat final', async () => {
    // 1. Inscription et connexion des deux rôles
    const teacher = await signUp(app, 'Sara', UserRole.TEACHER);
    const learner = await signUp(app, 'Lina', UserRole.LEARNER);

    // 2. Classe et invitation interne
    const { body: classroom } = await teacher
      .send('post', '/classes', { name: 'Développement web' })
      .expect(201);
    await teacher
      .send('post', `/classes/${classroom.id}/invitations`, {
        email: learner.email,
      })
      .expect(201);

    // 3. Acceptation depuis l'espace de l'apprenant
    const { body: received } = await learner
      .send('get', '/invitations/me')
      .expect(200);
    await learner
      .send('patch', `/invitations/${received[0].id}/accept`)
      .expect(200);

    // 4. Quiz mixte, créé puis publié
    const { body: quiz } = await teacher
      .send('post', `/classes/${classroom.id}/quizzes`, {
        title: 'Bases de NestJS',
      })
      .expect(201);
    for (const question of DEMO_QUESTIONS) {
      await teacher
        .send('post', `/quizzes/${quiz.id}/questions`, question)
        .expect(201);
    }
    await teacher.send('patch', `/quizzes/${quiz.id}/publish`).expect(200);

    // 5. L'apprenant lit le quiz, sans les bonnes réponses, et répond à tout
    const { body: published, text } = await learner
      .send('get', `/quizzes/${quiz.id}`)
      .expect(200);
    expect(text).not.toContain('isCorrect');
    expect(text).not.toContain('gradingInstructions');
    const [single, multiple, explain] = published.questions;
    const { body: attempt } = await learner
      .send('post', `/quizzes/${quiz.id}/attempts`, {
        answers: [
          { questionId: single.id, selectedOptionIds: [single.options[0].id] },
          {
            questionId: multiple.id,
            selectedOptionIds: [multiple.options[1].id, multiple.options[0].id],
          },
          { questionId: explain.id, text: 'Nest fournit les services.' },
        ],
      })
      .expect(201);
    expect(attempt.status).toBe('PENDING_REVIEW');

    // 6. Les QCM sont déjà corrigés ; le formateur note la réponse libre
    const { body: review } = await teacher
      .send('get', `/attempts/${attempt.id}`)
      .expect(200);
    expect(review.answers[0].awardedPoints).toBe(2);
    expect(review.answers[1].awardedPoints).toBe(3);
    await teacher
      .send('patch', `/attempts/${attempt.id}/answers/${explain.id}/grade`, {
        points: 4,
        comment: 'Ajouter un exemple',
      })
      .expect(200);

    // 7. Résultat final
    const { body: result } = await learner
      .send('get', `/attempts/${attempt.id}`)
      .expect(200);
    expect(result).toMatchObject({
      status: 'GRADED',
      totalPoints: 9,
      maxPoints: 10,
      percentage: 90,
    });
    expect(result.answers[2].comment).toBe('Ajouter un exemple');
  });
});
