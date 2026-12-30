import { Types } from 'mongoose';
import { AttemptStatus } from '../attempts/enums/attempt-status.enum.js';
import type { Answer } from '../attempts/schemas/attempt.schema.js';
import { finalizeIfComplete, scoreQcm } from './scoring.js';

const option = (isCorrect: boolean) => ({
  _id: new Types.ObjectId(),
  text: '',
  isCorrect,
});

describe('scoreQcm', () => {
  const [a, b, c] = [option(true), option(true), option(false)];
  const question = { points: 3, options: [a, b, c] };

  it.each([
    ['ensemble exact', [a, b], 3],
    ['ensemble exact dans un autre ordre', [b, a], 3],
    ['ensemble incomplet', [a], 0],
    ['une proposition en trop', [a, b, c], 0],
    ['bonne taille mais une erreur', [a, c], 0],
    ['aucune proposition', [], 0],
  ])('%s', (_cas, selected, expected) => {
    expect(
      scoreQcm(
        question,
        selected.map(({ _id }) => _id),
      ),
    ).toBe(expected);
  });
});

describe('finalizeIfComplete', () => {
  const attempt = (maxPoints: number, ...points: (number | undefined)[]) => ({
    maxPoints,
    status: AttemptStatus.PENDING_REVIEW,
    answers: points.map((awardedPoints): Answer => ({
      questionId: new Types.ObjectId(),
      selectedOptionIds: [],
      awardedPoints,
    })),
  });

  it('calcule le total et le pourcentage quand tout est noté', () => {
    const graded = attempt(10, 2, 0, 4);
    finalizeIfComplete(graded);
    expect(graded).toMatchObject({
      status: 'GRADED',
      totalPoints: 6,
      percentage: 60,
    });
  });

  it('arrondit le pourcentage à deux décimales', () => {
    const graded = attempt(3, 1);
    finalizeIfComplete(graded);
    expect(graded).toMatchObject({ percentage: 33.33 });
  });

  it('ne change rien tant qu’une réponse n’est pas notée', () => {
    const pending = attempt(10, 2, undefined);
    finalizeIfComplete(pending);
    expect(pending.status).toBe('PENDING_REVIEW');
    expect(pending).not.toHaveProperty('totalPoints');
  });
});
