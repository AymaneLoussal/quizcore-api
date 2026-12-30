import type { Types } from 'mongoose';
import { AttemptStatus } from '../attempts/enums/attempt-status.enum.js';
import type { Attempt } from '../attempts/schemas/attempt.schema.js';
import { sumPoints } from '../quizzes/points.js';
import type { Question } from '../quizzes/schemas/question.schema.js';

/**
 * Tous les points si l'ensemble choisi est exactement l'ensemble correct, sinon 0.
 * L'ordre ne compte pas. Les répétitions sont déjà refusées à la soumission.
 */
export function scoreQcm(
  question: Pick<Question, 'options' | 'points'>,
  selectedOptionIds: Types.ObjectId[],
): number {
  const correctIds = new Set(
    question.options
      .filter(({ isCorrect }) => isCorrect)
      .map(({ _id }) => _id.toString()),
  );
  const isExact =
    selectedOptionIds.length === correctIds.size &&
    selectedOptionIds.every((id) => correctIds.has(id.toString()));
  return isExact ? question.points : 0;
}

type Gradable = Pick<
  Attempt,
  | 'answers'
  | 'maxPoints'
  | 'status'
  | 'totalPoints'
  | 'percentage'
  | 'finalizedAt'
>;

/** Calcule la note finale si toutes les réponses sont notées ; sinon ne change rien. */
export function finalizeIfComplete(attempt: Gradable): void {
  const points: number[] = [];
  for (const { awardedPoints } of attempt.answers) {
    // Une note de 0 compte comme une réponse notée : on teste l'absence, pas la valeur.
    if (awardedPoints === undefined || awardedPoints === null) return;
    points.push(awardedPoints);
  }
  attempt.totalPoints = sumPoints(points);
  attempt.percentage =
    Math.round((attempt.totalPoints / attempt.maxPoints) * 10000) / 100;
  attempt.status = AttemptStatus.GRADED;
  attempt.finalizedAt = new Date();
}
