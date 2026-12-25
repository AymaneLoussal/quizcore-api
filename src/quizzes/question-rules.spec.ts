import { ChoiceMode } from './enums/choice-mode.enum.js';
import { QuestionType } from './enums/question-type.enum.js';
import { sumPoints } from './points.js';
import { findQuestionErrors } from './question-rules.js';

const right = (text: string) => ({ text, isCorrect: true });
const wrong = (text: string) => ({ text, isCorrect: false });
const qcm = (
  choiceMode: ChoiceMode | undefined,
  ...options: ReturnType<typeof right>[]
) => ({
  type: QuestionType.QCM,
  choiceMode,
  options,
});

describe('Règles des questions', () => {
  it.each([
    ['choix unique', qcm(ChoiceMode.SINGLE, right('a'), wrong('b'))],
    [
      'choix multiple',
      qcm(ChoiceMode.MULTIPLE, right('a'), right('b'), wrong('c')),
    ],
    [
      'choix multiple avec une seule bonne réponse',
      qcm(ChoiceMode.MULTIPLE, right('a'), wrong('b')),
    ],
    [
      'Explain',
      {
        type: QuestionType.EXPLAIN,
        options: [],
        gradingInstructions: 'Citer la DI',
      },
    ],
  ])('accepte : %s', (_cas, question) => {
    expect(findQuestionErrors(question)).toEqual([]);
  });

  it.each([
    ['choiceMode absent', qcm(undefined, right('a'), wrong('b'))],
    ['une seule proposition', qcm(ChoiceMode.SINGLE, right('a'))],
    [
      'propositions identiques',
      qcm(ChoiceMode.SINGLE, right('Oui'), wrong(' oui ')),
    ],
    ['aucune bonne réponse', qcm(ChoiceMode.MULTIPLE, wrong('a'), wrong('b'))],
    [
      'deux bonnes réponses en choix unique',
      qcm(ChoiceMode.SINGLE, right('a'), right('b')),
    ],
    [
      'consignes sur un QCM',
      {
        ...qcm(ChoiceMode.SINGLE, right('a'), wrong('b')),
        gradingInstructions: 'x',
      },
    ],
    [
      'Explain avec choiceMode',
      {
        type: QuestionType.EXPLAIN,
        choiceMode: ChoiceMode.SINGLE,
        options: [],
      },
    ],
    [
      'Explain avec propositions',
      { type: QuestionType.EXPLAIN, options: [right('a')] },
    ],
  ])('refuse : %s', (_cas, question) => {
    expect(findQuestionErrors(question)).toHaveLength(1);
  });
});

it('additionne les points sans erreur d’arrondi', () => {
  expect(sumPoints([0.1, 0.2])).toBe(0.3);
});
