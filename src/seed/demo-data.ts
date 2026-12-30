import type { RegisterDto } from '../auth/dto/register.dto.js';
import { ChoiceMode } from '../quizzes/enums/choice-mode.enum.js';
import type { CreateQuestionDto } from '../quizzes/dto/create-question.dto.js';
import { QuestionType } from '../quizzes/enums/question-type.enum.js';
import { UserRole } from '../users/enums/user-role.enum.js';

/** Mot de passe public, commun aux comptes de démonstration. */
export const DEMO_PASSWORD = 'demo12345';

const account = (name: string, email: string, role: UserRole): RegisterDto => ({
  name,
  email,
  password: DEMO_PASSWORD,
  role,
});

export const DEMO_ACCOUNTS = {
  /** Propriétaire de la classe. */
  sara: account('Sara Alami', 'sara@demo.example.com', UserRole.TEACHER),
  /** Membre de la classe, avec une tentative à corriger. */
  lina: account('Lina Berrada', 'lina@demo.example.com', UserRole.LEARNER),
  /** Invitation en attente. */
  adam: account('Adam Tazi', 'adam@demo.example.com', UserRole.LEARNER),
  /** Invitation refusée. */
  yanis: account('Yanis Idrissi', 'yanis@demo.example.com', UserRole.LEARNER),
};

/** Quiz mixte sur 10 points : 2 + 3 + 5. */
export const DEMO_QUESTIONS: CreateQuestionDto[] = [
  {
    type: QuestionType.QCM,
    statement: 'Que déclare le décorateur @Injectable() ?',
    points: 2,
    choiceMode: ChoiceMode.SINGLE,
    options: [
      { text: 'Un provider', isCorrect: true },
      { text: 'Une route', isCorrect: false },
      { text: 'Un schéma MongoDB', isCorrect: false },
    ],
  },
  {
    type: QuestionType.QCM,
    statement: 'Quels décorateurs déclarent une route HTTP ?',
    points: 3,
    choiceMode: ChoiceMode.MULTIPLE,
    options: [
      { text: '@Get()', isCorrect: true },
      { text: '@Post()', isCorrect: true },
      { text: '@Module()', isCorrect: false },
    ],
  },
  {
    type: QuestionType.EXPLAIN,
    statement: 'Expliquez à quoi sert l’injection de dépendances.',
    points: 5,
    gradingInstructions:
      '3 points pour la définition, 2 points pour un exemple.',
  },
];
