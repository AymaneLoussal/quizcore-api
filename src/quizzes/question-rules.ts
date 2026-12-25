import { ChoiceMode } from './enums/choice-mode.enum.js';
import { QuestionType } from './enums/question-type.enum.js';
import type { Question } from './schemas/question.schema.js';

type QuestionContent = Pick<
  Question,
  'type' | 'choiceMode' | 'gradingInstructions'
> & {
  options: { text: string; isCorrect: boolean }[];
};

/** Renvoie la liste des règles non respectées ; vide si la question est valide. */
export function findQuestionErrors(question: QuestionContent): string[] {
  return question.type === QuestionType.QCM
    ? findQcmErrors(question)
    : findExplainErrors(question);
}

function findQcmErrors({
  choiceMode,
  options,
  gradingInstructions,
}: QuestionContent): string[] {
  const errors: string[] = [];
  const correctCount = options.filter((option) => option.isCorrect).length;
  const distinctTexts = new Set(
    options.map((option) => option.text.trim().toLowerCase()),
  );

  if (!choiceMode) errors.push('Un QCM doit préciser choiceMode');
  if (options.length < 2)
    errors.push('Un QCM doit avoir au moins deux propositions');
  if (distinctTexts.size < options.length)
    errors.push('Les propositions doivent être distinctes');
  if (correctCount === 0)
    errors.push('Un QCM doit avoir au moins une bonne réponse');
  if (choiceMode === ChoiceMode.SINGLE && correctCount > 1) {
    errors.push('Un QCM à choix unique ne peut avoir qu’une bonne réponse');
  }
  if (gradingInstructions)
    errors.push('Un QCM n’a pas de consignes de correction');
  return errors;
}

function findExplainErrors({ choiceMode, options }: QuestionContent): string[] {
  const errors: string[] = [];
  if (choiceMode) errors.push('Une question Explain n’a pas de choiceMode');
  if (options.length > 0)
    errors.push('Une question Explain n’a pas de propositions');
  return errors;
}
