import { ChoiceMode } from '../quizzes/enums/choice-mode.enum.js';
import { QuestionType } from '../quizzes/enums/question-type.enum.js';
import type { Question } from '../quizzes/schemas/question.schema.js';

export interface SubmittedAnswer {
  questionId: string;
  selectedOptionIds: string[];
  text?: string;
}

/** Vérifie qu'il y a exactement une réponse valide par question ; renvoie les erreurs. */
export function findAnswerErrors(
  questions: Question[],
  answers: SubmittedAnswer[],
): string[] {
  const errors: string[] = [];
  const questionIds = new Set(questions.map(({ _id }) => _id.toString()));

  for (const { questionId } of answers) {
    if (!questionIds.has(questionId))
      errors.push(`La question ${questionId} n’est pas dans ce quiz`);
  }
  for (const question of questions) {
    const id = question._id.toString();
    const matching = answers.filter((answer) => answer.questionId === id);
    if (matching.length === 0)
      errors.push(`Réponse manquante à la question ${id}`);
    else if (matching.length > 1)
      errors.push(`Plusieurs réponses à la question ${id}`);
    else {
      const error = findAnswerError(question, matching[0]);
      if (error) errors.push(`Question ${id} : ${error}`);
    }
  }
  return errors;
}

function findAnswerError(
  question: Question,
  answer: SubmittedAnswer,
): string | undefined {
  const { selectedOptionIds: selected, text } = answer;

  if (question.type === QuestionType.EXPLAIN) {
    if (selected.length > 0)
      return 'une réponse Explain n’a pas de propositions';
    return text ? undefined : 'le texte est obligatoire';
  }

  const optionIds = new Set(question.options.map(({ _id }) => _id.toString()));
  if (text) return 'une réponse QCM n’a pas de texte';
  if (selected.length === 0) return 'choisir au moins une proposition';
  if (new Set(selected).size < selected.length) return 'proposition répétée';
  if (selected.some((id) => !optionIds.has(id))) return 'proposition inconnue';
  if (question.choiceMode === ChoiceMode.SINGLE && selected.length > 1) {
    return 'une seule proposition autorisée';
  }
  return undefined;
}
