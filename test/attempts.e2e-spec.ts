import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import { UserRole } from '../src/users/enums/user-role.enum.js';
import { createTestApp } from './create-test-app.js';
import { signUp, type TestUser } from './sign-up.js';

interface TeacherQuestion {
  id: string;
  options: { id: string; isCorrect: boolean }[];
}

const option = (text: string, isCorrect: boolean) => ({ text, isCorrect });
const single = {
  type: 'QCM',
  statement: 'Que décore @Injectable() ?',
  points: 2,
  choiceMode: 'SINGLE',
  options: [option('Un provider', true), option('Une route', false)],
};
const multiple = {
  type: 'QCM',
  statement: 'Quels décorateurs déclarent une route ?',
  points: 3,
  choiceMode: 'MULTIPLE',
  options: [
    option('@Get()', true),
    option('@Post()', true),
    option('@Module()', false),
  ],
};
const explain = {
  type: 'EXPLAIN',
  statement: 'Expliquez l’injection de dépendances.',
  points: 5,
  gradingInstructions: 'Attendre un exemple',
};

describe('Tentatives et correction (e2e)', () => {
  let app: INestApplication<App>;
  let teacher: TestUser;
  let otherTeacher: TestUser;
  let lina: TestUser;
  let adam: TestUser;
  let outsider: TestUser;
  let classId: string;

  beforeAll(async () => {
    app = await createTestApp();
    teacher = await signUp(app, 'Sara', UserRole.TEACHER);
    otherTeacher = await signUp(app, 'Omar', UserRole.TEACHER);
    lina = await signUp(app, 'Lina', UserRole.LEARNER);
    adam = await signUp(app, 'Adam', UserRole.LEARNER);
    outsider = await signUp(app, 'Nora', UserRole.LEARNER);

    const classroom = await teacher
      .send('post', '/classes', { name: 'Web 2A' })
      .expect(201);
    classId = classroom.body.id;
    for (const learner of [lina, adam]) {
      const { body } = await teacher
        .send('post', `/classes/${classId}/invitations`, {
          email: learner.email,
        })
        .expect(201);
      await learner.send('patch', `/invitations/${body.id}/accept`).expect(200);
    }
  });

  afterAll(() => app?.close());

  /** Crée et publie un quiz ; renvoie ses questions telles que le formateur les voit. */
  const publishQuiz = async (...questions: object[]) => {
    const { body: quiz } = await teacher
      .send('post', `/classes/${classId}/quizzes`, { title: 'Bases de NestJS' })
      .expect(201);
    for (const question of questions) {
      await teacher
        .send('post', `/quizzes/${quiz.id}/questions`, question)
        .expect(201);
    }
    const { body } = await teacher
      .send('patch', `/quizzes/${quiz.id}/publish`)
      .expect(200);
    return {
      quizId: body.id as string,
      questions: body.questions as TeacherQuestion[],
    };
  };
  const right = ({ id, options }: TeacherQuestion) => ({
    questionId: id,
    selectedOptionIds: options.filter((o) => o.isCorrect).map((o) => o.id),
  });
  const firstOnly = ({ id, options }: TeacherQuestion) => ({
    questionId: id,
    selectedOptionIds: [options[0].id],
  });
  const written = ({ id }: TeacherQuestion) => ({
    questionId: id,
    text: 'Nest fournit le service',
  });
  const submit = (quizId: string, answers: unknown, user = lina) =>
    user.send('post', `/quizzes/${quizId}/attempts`, { answers });
  const grade = (
    attemptId: string,
    questionId: string,
    body: object,
    user = teacher,
  ) =>
    user.send(
      'patch',
      `/attempts/${attemptId}/answers/${questionId}/grade`,
      body,
    );

  it('suit le parcours complet d’un quiz mixte jusqu’à la note finale', async () => {
    const { quizId, questions } = await publishQuiz(single, multiple, explain);
    const [q1, q2, q3] = questions;

    // QCM 1 juste (2/2), QCM 2 incomplet (0/3), réponses envoyées dans le désordre.
    const submitted = await submit(quizId, [
      written(q3),
      firstOnly(q2),
      right(q1),
    ]).expect(201);
    const attemptId = submitted.body.id;
    expect(submitted.body).toMatchObject({
      status: 'PENDING_REVIEW',
      maxPoints: 10,
    });
    expect(
      submitted.body.answers.map(
        (a: { question: { id: string } }) => a.question.id,
      ),
    ).toEqual([q1.id, q2.id, q3.id]);

    // En attente : l'apprenant ne voit aucune note, le formateur voit celles des QCM.
    const pending = await lina
      .send('get', `/attempts/${attemptId}`)
      .expect(200);
    for (const secret of [
      'awardedPoints',
      'totalPoints',
      'isCorrect',
      'correctOptionIds',
      'gradingInstructions',
    ]) {
      expect(submitted.text).not.toContain(secret);
      expect(pending.text).not.toContain(secret);
    }
    const review = await teacher
      .send('get', `/attempts/${attemptId}`)
      .expect(200);
    expect(review.body.answers[0].awardedPoints).toBe(2);
    expect(review.body.answers[1].awardedPoints).toBe(0);
    expect(review.body.answers[2]).not.toHaveProperty('awardedPoints');

    const graded = await grade(attemptId, q3.id, {
      points: 4,
      comment: 'Bien',
    }).expect(200);
    expect(graded.body).toMatchObject({
      status: 'GRADED',
      totalPoints: 6,
      percentage: 60,
    });

    // Corrigée, quiz encore publié : les notes, mais pas les bonnes réponses.
    const result = await lina.send('get', `/attempts/${attemptId}`).expect(200);
    expect(result.body).toMatchObject({ totalPoints: 6, percentage: 60 });
    expect(result.body.answers[2]).toMatchObject({
      awardedPoints: 4,
      comment: 'Bien',
    });
    expect(result.text).not.toContain('correctOptionIds');

    // Quiz clôturé : les bonnes réponses des QCM apparaissent.
    await teacher.send('patch', `/quizzes/${quizId}/close`).expect(200);
    const closed = await lina.send('get', `/attempts/${attemptId}`).expect(200);
    expect(closed.body.answers[1].correctOptionIds).toEqual(
      right(q2).selectedOptionIds,
    );
    expect(closed.text).not.toContain('gradingInstructions');
  });

  it('calcule la note tout de suite si le quiz n’a que des QCM', async () => {
    const { quizId, questions } = await publishQuiz(single, multiple);
    const { body } = await submit(quizId, questions.map(right)).expect(201);
    expect(body).toMatchObject({
      status: 'GRADED',
      totalPoints: 5,
      percentage: 100,
    });
  });

  it('refuse une seconde soumission, même simultanée (409)', async () => {
    const { quizId, questions } = await publishQuiz(single);
    const answers = questions.map(right);
    const results = await Promise.all([
      submit(quizId, answers),
      submit(quizId, answers),
    ]);
    expect(new Set(results.map(({ status }) => status))).toEqual(
      new Set([201, 409]),
    );
    await submit(quizId, answers).expect(409);
  });

  it('refuse des réponses incomplètes ou invalides (400)', async () => {
    const { quizId, questions } = await publishQuiz(single, multiple, explain);
    const [q1, q2, q3] = questions;
    const valid = [right(q1), right(q2), written(q3)];
    const [optionId] = right(q1).selectedOptionIds;

    const invalid: [string, unknown][] = [
      ['réponses absentes', undefined],
      ['question sans réponse', valid.slice(1)],
      ['deux réponses à une question', [...valid, right(q1)]],
      [
        'question étrangère',
        [...valid, { questionId: '0123456789abcdef01234567', text: 'x' }],
      ],
      [
        'aucune proposition',
        [{ questionId: q1.id, selectedOptionIds: [] }, ...valid.slice(1)],
      ],
      [
        'choix unique avec deux propositions',
        [
          { questionId: q1.id, selectedOptionIds: q1.options.map((o) => o.id) },
          ...valid.slice(1),
        ],
      ],
      [
        'proposition répétée',
        [
          { questionId: q1.id, selectedOptionIds: [optionId, optionId] },
          ...valid.slice(1),
        ],
      ],
      [
        'proposition d’une autre question',
        [
          { questionId: q1.id, selectedOptionIds: [q2.options[0].id] },
          ...valid.slice(1),
        ],
      ],
      ['texte vide', [valid[0], valid[1], { questionId: q3.id, text: '  ' }]],
      ['note imposée', [{ ...valid[0], awardedPoints: 2 }, ...valid.slice(1)]],
    ];
    for (const [label, answers] of invalid) {
      const { status } = await submit(quizId, answers);
      expect(status, label).toBe(400);
    }
    // Aucun refus n'a consommé la tentative unique.
    await submit(quizId, valid).expect(201);
  });

  it('refuse un brouillon ou un quiz clôturé (409), mais permet de finir la correction', async () => {
    const { body: draft } = await teacher
      .send('post', `/classes/${classId}/quizzes`, { title: 'Brouillon' })
      .expect(201);
    await submit(draft.id, []).expect(409);

    const { quizId, questions } = await publishQuiz(explain);
    const { body } = await submit(quizId, questions.map(written)).expect(201);
    await teacher.send('patch', `/quizzes/${quizId}/close`).expect(200);
    await submit(quizId, questions.map(written), adam).expect(409);
    await grade(body.id, questions[0].id, { points: 0 }).expect(200);
  });

  it('encadre la notation Explain', async () => {
    const { quizId, questions } = await publishQuiz(single, explain, explain);
    const [q1, q2, q3] = questions;
    const { body } = await submit(quizId, [
      right(q1),
      written(q2),
      written(q3),
    ]).expect(201);

    await grade(body.id, q2.id, { points: 5.5 }).expect(400);
    await grade(body.id, q2.id, { points: -1 }).expect(400);
    await grade(body.id, q2.id, {}).expect(400);
    await grade(body.id, q1.id, { points: 1 }).expect(400);
    await grade(body.id, '0123456789abcdef01234567', { points: 1 }).expect(404);

    // Une note reste modifiable tant que la tentative n'est pas finalisée.
    const first = await grade(body.id, q2.id, { points: 1 }).expect(200);
    expect(first.body.status).toBe('PENDING_REVIEW');
    await grade(body.id, q2.id, { points: 5 }).expect(200);
    const last = await grade(body.id, q3.id, { points: 0 }).expect(200);
    expect(last.body).toMatchObject({
      status: 'GRADED',
      totalPoints: 7,
      percentage: 58.33,
    });
    await grade(body.id, q3.id, { points: 5 }).expect(409);
  });

  it('ne perd aucune note si deux corrections arrivent en même temps', async () => {
    const { quizId, questions } = await publishQuiz(explain, explain);
    const { body } = await submit(quizId, questions.map(written)).expect(201);
    const results = await Promise.all(
      questions.map(({ id }) => grade(body.id, id, { points: 5 })),
    );
    // Une correction refusée (409) se rejoue ; la tentative finit toujours corrigée.
    for (const [index, { status }] of results.entries()) {
      if (status === 409)
        await grade(body.id, questions[index].id, { points: 5 }).expect(200);
      else expect(status).toBe(200);
    }
    const { body: final } = await teacher
      .send('get', `/attempts/${body.id}`)
      .expect(200);
    expect(final).toMatchObject({
      status: 'GRADED',
      totalPoints: 10,
      percentage: 100,
    });
  });

  it('protège les tentatives des autres (403)', async () => {
    const { quizId, questions } = await publishQuiz(explain);
    const answers = questions.map(written);
    await submit(quizId, answers, outsider).expect(403);
    await submit(quizId, answers, teacher).expect(403);
    const { body } = await submit(quizId, answers).expect(201);

    await adam.send('get', `/attempts/${body.id}`).expect(403);
    await otherTeacher.send('get', `/attempts/${body.id}`).expect(403);
    await otherTeacher.send('get', `/quizzes/${quizId}/attempts`).expect(403);
    await lina.send('get', `/quizzes/${quizId}/attempts`).expect(403);
    await grade(body.id, questions[0].id, { points: 5 }, otherTeacher).expect(
      403,
    );
    await grade(body.id, questions[0].id, { points: 5 }, lina).expect(403);
  });

  it('liste les tentatives du quiz au formateur et les siennes à l’apprenant', async () => {
    const { quizId, questions } = await publishQuiz(single);
    const { body } = await submit(quizId, questions.map(right), adam).expect(
      201,
    );

    const received = await teacher
      .send('get', `/quizzes/${quizId}/attempts`)
      .expect(200);
    expect(received.body).toHaveLength(1);
    expect(received.body[0]).toMatchObject({
      id: body.id,
      learner: { id: adam.id, name: 'Adam' },
      percentage: 100,
    });

    const mine = await adam.send('get', '/attempts/me').expect(200);
    expect(mine.body).toHaveLength(1);
    expect(mine.body[0]).toMatchObject({
      id: body.id,
      quizId,
      quizTitle: 'Bases de NestJS',
    });
  });
});
