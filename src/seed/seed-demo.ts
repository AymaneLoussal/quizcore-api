import type { INestApplicationContext } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { type Model, Types } from 'mongoose';
import { AttemptsService } from '../attempts/attempts.service.js';
import { Attempt } from '../attempts/schemas/attempt.schema.js';
import { AuthService } from '../auth/auth.service.js';
import { ClassesService } from '../classes/classes.service.js';
import { Classroom } from '../classes/schemas/classroom.schema.js';
import { Membership } from '../classes/schemas/membership.schema.js';
import { InvitationsService } from '../invitations/invitations.service.js';
import { Invitation } from '../invitations/schemas/invitation.schema.js';
import { QuestionsService } from '../quizzes/questions.service.js';
import { QuizzesService } from '../quizzes/quizzes.service.js';
import { Quiz } from '../quizzes/schemas/quiz.schema.js';
import { User } from '../users/schemas/user.schema.js';
import { DEMO_ACCOUNTS, DEMO_QUESTIONS } from './demo-data.js';

/**
 * Remet les données de démonstration dans leur état de départ.
 * Tout passe par les services : les règles métier s'appliquent comme dans l'API.
 */
export async function seedDemo(app: INestApplicationContext): Promise<void> {
  await removeDemo(app);

  // strict: false permet de lire un service déclaré dans n'importe quel module.
  const auth = app.get(AuthService, { strict: false });
  const classes = app.get(ClassesService, { strict: false });
  const invitations = app.get(InvitationsService, { strict: false });
  const quizzes = app.get(QuizzesService, { strict: false });
  const questions = app.get(QuestionsService, { strict: false });
  const attempts = app.get(AttemptsService, { strict: false });

  const sara = await auth.register(DEMO_ACCOUNTS.sara);
  const lina = await auth.register(DEMO_ACCOUNTS.lina);
  const adam = await auth.register(DEMO_ACCOUNTS.adam);
  const yanis = await auth.register(DEMO_ACCOUNTS.yanis);

  const classroom = await classes.create(sara.id, {
    name: 'Développement web 2A',
    description: 'Classe de démonstration',
  });

  // Une invitation par statut : acceptée, en attente, refusée.
  const invite = async (email: string) => {
    const { id } = await invitations.invite(classroom._id, sara.id, email);
    return new Types.ObjectId(id);
  };
  await invitations.accept(await invite(lina.email), lina.id);
  await invite(adam.email);
  await invitations.refuse(await invite(yanis.email), yanis.id);

  const draft = await quizzes.create(classroom._id, sara.id, {
    title: 'MongoDB et Mongoose (brouillon)',
  });
  await questions.add(draft._id, sara.id, DEMO_QUESTIONS[2]);

  const mixed = await quizzes.create(classroom._id, sara.id, {
    title: 'Bases de NestJS',
    description: 'Deux QCM et une question à réponse libre',
  });
  for (const question of DEMO_QUESTIONS) {
    await questions.add(mixed._id, sara.id, question);
  }
  const published = await quizzes.publish(mixed._id, sara.id);

  // Lina : premier QCM juste, second incomplet, réponse libre à corriger.
  const [single, multiple, explain] = published.questions;
  await attempts.submit(
    published._id,
    { id: lina.id, role: lina.role },
    {
      answers: [
        {
          questionId: single._id.toString(),
          selectedOptionIds: [single.options[0]._id.toString()],
        },
        {
          questionId: multiple._id.toString(),
          selectedOptionIds: [multiple.options[0]._id.toString()],
        },
        {
          questionId: explain._id.toString(),
          text: 'Nest crée les services et les fournit aux classes qui en ont besoin.',
        },
      ],
    },
  );
}

/** Supprime seulement les comptes de démonstration et ce qui leur est lié. */
async function removeDemo(app: INestApplicationContext): Promise<void> {
  const model = <T>(entity: { name: string }) =>
    app.get<Model<T>>(getModelToken(entity.name), { strict: false });
  const users = model<User>(User);
  const classrooms = model<Classroom>(Classroom);
  const quizzes = model<Quiz>(Quiz);

  const emails = Object.values(DEMO_ACCOUNTS).map(({ email }) => email);
  const userIds = idsOf(await users.find({ email: { $in: emails } }));
  const classIds = idsOf(
    await classrooms.find({ teacherId: { $in: userIds } }),
  );
  const quizIds = idsOf(await quizzes.find({ classId: { $in: classIds } }));

  const ofDemoClassOrLearner = {
    $or: [{ classId: { $in: classIds } }, { learnerId: { $in: userIds } }],
  };
  await model<Attempt>(Attempt).deleteMany({
    $or: [{ quizId: { $in: quizIds } }, { learnerId: { $in: userIds } }],
  });
  await quizzes.deleteMany({ _id: { $in: quizIds } });
  await model<Invitation>(Invitation).deleteMany(ofDemoClassOrLearner);
  await model<Membership>(Membership).deleteMany(ofDemoClassOrLearner);
  await classrooms.deleteMany({ _id: { $in: classIds } });
  // Les comptes en dernier : après une interruption, relancer la commande suffit.
  await users.deleteMany({ _id: { $in: userIds } });
}

const idsOf = (documents: { _id: Types.ObjectId }[]) =>
  documents.map(({ _id }) => _id);
