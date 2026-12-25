import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import { UserRole } from '../src/users/enums/user-role.enum.js';
import { createTestApp } from './create-test-app.js';
import { signUp, type TestUser } from './sign-up.js';

const qcm = {
  type: 'QCM',
  statement: 'Que décore @Injectable() ?',
  points: 2,
  choiceMode: 'SINGLE',
  options: [
    { text: 'Un provider', isCorrect: true },
    { text: 'Une route', isCorrect: false },
  ],
};
const explain = {
  type: 'EXPLAIN',
  statement: 'Expliquez l’injection de dépendances.',
  points: 3.5,
  gradingInstructions: 'Attendre un exemple',
};

describe('Quiz et questions (e2e)', () => {
  let app: INestApplication<App>;
  let teacher: TestUser;
  let otherTeacher: TestUser;
  let member: TestUser;
  let outsider: TestUser;
  let classId: string;
  let quizId: string;

  const addQuestion = (body: object, user = teacher) =>
    user.send('post', `/quizzes/${quizId}/questions`, body);
  const publish = (user = teacher) =>
    user.send('patch', `/quizzes/${quizId}/publish`);
  const close = (user = teacher) =>
    user.send('patch', `/quizzes/${quizId}/close`);

  beforeAll(async () => {
    app = await createTestApp();
    teacher = await signUp(app, 'Sara', UserRole.TEACHER);
    otherTeacher = await signUp(app, 'Omar', UserRole.TEACHER);
    member = await signUp(app, 'Lina', UserRole.LEARNER);
    outsider = await signUp(app, 'Adam', UserRole.LEARNER);

    const classroom = await teacher
      .send('post', '/classes', { name: 'Web 2A' })
      .expect(201);
    classId = classroom.body.id;
    const invitation = await teacher
      .send('post', `/classes/${classId}/invitations`, { email: member.email })
      .expect(201);
    await member
      .send('patch', `/invitations/${invitation.body.id}/accept`)
      .expect(200);
  });

  // Chaque test part d'un nouveau brouillon vide.
  beforeEach(async () => {
    const { body } = await teacher
      .send('post', `/classes/${classId}/quizzes`, { title: 'Bases de NestJS' })
      .expect(201);
    expect(body).toMatchObject({
      status: 'DRAFT',
      questions: [],
      maxPoints: 0,
    });
    quizId = body.id;
  });

  afterAll(() => app?.close());

  it('prépare, publie puis clôture un quiz mixte', async () => {
    await addQuestion(qcm).expect(201);
    await addQuestion(explain).expect(201);

    const published = await publish().expect(200);
    expect(published.body).toMatchObject({
      status: 'PUBLISHED',
      questionCount: 2,
      maxPoints: 5.5,
      publishedAt: expect.any(String),
    });

    const closed = await close().expect(200);
    expect(closed.body).toMatchObject({
      status: 'CLOSED',
      closedAt: expect.any(String),
    });
  });

  it('ne montre jamais les bonnes réponses ni les consignes à l’apprenant', async () => {
    await addQuestion(qcm).expect(201);
    await addQuestion(explain).expect(201);
    await publish().expect(200);

    const { body, text } = await member
      .send('get', `/quizzes/${quizId}`)
      .expect(200);
    expect(body.questions).toHaveLength(2);
    expect(body.questions[0].options[0]).toEqual({
      id: expect.any(String),
      text: 'Un provider',
    });
    expect(text).not.toContain('isCorrect');
    expect(text).not.toContain('gradingInstructions');
    expect(text).not.toContain(explain.gradingInstructions);

    const list = await member
      .send('get', `/classes/${classId}/quizzes`)
      .expect(200);
    expect(list.text).not.toContain('isCorrect');

    const full = await teacher.send('get', `/quizzes/${quizId}`).expect(200);
    expect(full.body.questions[0].options[0].isCorrect).toBe(true);
    expect(full.body.questions[1].gradingInstructions).toBe(
      explain.gradingInstructions,
    );
  });

  it('montre à l’apprenant les quiz publiés seulement', async () => {
    const listed = async () => {
      const { body } = await member
        .send('get', `/classes/${classId}/quizzes`)
        .expect(200);
      return body.some((quiz: { id: string }) => quiz.id === quizId);
    };
    await addQuestion(qcm).expect(201);
    expect(await listed()).toBe(false);
    await member.send('get', `/quizzes/${quizId}`).expect(404);

    await publish().expect(200);
    expect(await listed()).toBe(true);

    await close().expect(200);
    expect(await listed()).toBe(false);
    await member.send('get', `/quizzes/${quizId}`).expect(404);
  });

  it('fige le contenu dès la publication (409)', async () => {
    const { body: question } = await addQuestion(qcm).expect(201);
    await publish().expect(200);

    const questionPath = `/quizzes/${quizId}/questions/${question.id}`;
    await addQuestion(explain).expect(409);
    await teacher.send('patch', questionPath, { points: 9 }).expect(409);
    await teacher.send('delete', questionPath).expect(409);
    await teacher
      .send('patch', `/quizzes/${quizId}`, { title: 'Autre' })
      .expect(409);
    await teacher.send('delete', `/quizzes/${quizId}`).expect(409);
    await publish().expect(409);
  });

  it('refuse de publier un quiz vide et de clôturer un brouillon (409)', async () => {
    await publish().expect(409);
    await close().expect(409);
  });

  it.each([
    ['barème nul', { ...qcm, points: 0 }],
    ['barème négatif', { ...qcm, points: -1 }],
    ['barème en texte', { ...qcm, points: '2' }],
    ['énoncé vide', { ...qcm, statement: ' ' }],
    ['type inconnu', { ...qcm, type: 'VRAI_FAUX' }],
    [
      'proposition sans isCorrect',
      { ...qcm, options: [{ text: 'a' }, qcm.options[0]] },
    ],
    [
      'champ inconnu dans une proposition',
      { ...qcm, options: [{ ...qcm.options[0], x: 1 }, qcm.options[1]] },
    ],
    ['options qui n’est pas un tableau', { ...qcm, options: 'a' }],
    [
      'aucune bonne réponse',
      { ...qcm, options: [qcm.options[1], { text: 'b', isCorrect: false }] },
    ],
    ['Explain avec propositions', { ...explain, options: qcm.options }],
  ])('refuse une question : %s (400)', async (_cas, body) => {
    await addQuestion(body).expect(400);
  });

  it('modifie une question en gardant les champs omis et en revérifiant les règles', async () => {
    const { body: question } = await addQuestion(qcm).expect(201);
    const path = `/quizzes/${quizId}/questions/${question.id}`;

    const { body } = await teacher
      .send('patch', path, { points: 4 })
      .expect(200);
    expect(body).toEqual({ ...question, points: 4 });

    // Deux bonnes réponses sont interdites tant que le choix est unique.
    const options = qcm.options.map(({ text }) => ({ text, isCorrect: true }));
    await teacher.send('patch', path, { options }).expect(400);
    await teacher
      .send('patch', path, { options, choiceMode: 'MULTIPLE' })
      .expect(200);
    await teacher.send('patch', path, { choiceMode: null }).expect(400);
    await teacher.send('patch', path, { type: 'EXPLAIN' }).expect(400);
  });

  it('retire une question, puis supprime le brouillon', async () => {
    const { body: question } = await addQuestion(qcm).expect(201);
    const path = `/quizzes/${quizId}/questions/${question.id}`;
    await teacher.send('delete', path).expect(204);
    await teacher.send('delete', path).expect(404);
    await teacher.send('delete', `/quizzes/${quizId}`).expect(204);
    await teacher.send('get', `/quizzes/${quizId}`).expect(404);
  });

  it('garde un quiz cohérent si on publie et retire l’unique question en même temps', async () => {
    const { body: question } = await addQuestion(qcm).expect(201);
    const results = await Promise.all([
      publish(),
      teacher.send('delete', `/quizzes/${quizId}/questions/${question.id}`),
    ]);
    expect(results.filter(({ status }) => status === 409)).toHaveLength(1);

    const { body } = await teacher
      .send('get', `/quizzes/${quizId}`)
      .expect(200);
    expect(body.questionCount).toBe(body.status === 'PUBLISHED' ? 1 : 0);
  });

  it('refuse les autres formateurs, les apprenants et les non-membres (403)', async () => {
    const { body: question } = await addQuestion(qcm).expect(201);
    const questionPath = `/quizzes/${quizId}/questions/${question.id}`;

    for (const user of [otherTeacher, member]) {
      await user
        .send('post', `/classes/${classId}/quizzes`, { title: 'Intrus' })
        .expect(403);
      await user
        .send('patch', `/quizzes/${quizId}`, { title: 'Intrus' })
        .expect(403);
      await user.send('delete', `/quizzes/${quizId}`).expect(403);
      await addQuestion(qcm, user).expect(403);
      await user.send('patch', questionPath, { points: 1 }).expect(403);
      await user.send('delete', questionPath).expect(403);
      await publish(user).expect(403);
      await close(user).expect(403);
    }

    await publish().expect(200);
    for (const user of [otherTeacher, outsider]) {
      await user.send('get', `/quizzes/${quizId}`).expect(403);
      await user.send('get', `/classes/${classId}/quizzes`).expect(403);
    }
  });
});
