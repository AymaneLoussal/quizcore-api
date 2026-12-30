import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LearnerQuestionDto } from '../../quizzes/dto/learner-quiz.dto.js';
import { TeacherQuestionDto } from '../../quizzes/dto/teacher-quiz.dto.js';
import { QuestionType } from '../../quizzes/enums/question-type.enum.js';
import { QuizStatus } from '../../quizzes/enums/quiz-status.enum.js';
import type { Question } from '../../quizzes/schemas/question.schema.js';
import type { QuizDocument } from '../../quizzes/schemas/quiz.schema.js';
import { AttemptStatus } from '../enums/attempt-status.enum.js';
import type { Answer, AttemptDocument } from '../schemas/attempt.schema.js';
import { AttemptSummaryDto, toAttemptSummary } from './attempt-summary.dto.js';

class AnswerDto {
  @ApiProperty({ type: [String] })
  selectedOptionIds: string[];

  @ApiPropertyOptional()
  text?: string;

  @ApiPropertyOptional({
    description: 'Absent tant que la note n’est pas visible',
  })
  awardedPoints?: number;

  @ApiPropertyOptional()
  comment?: string;
}

export class TeacherAnswerDto extends AnswerDto {
  @ApiProperty({ type: TeacherQuestionDto })
  question: TeacherQuestionDto;
}

export class LearnerAnswerDto extends AnswerDto {
  @ApiProperty({ type: LearnerQuestionDto })
  question: LearnerQuestionDto;

  @ApiPropertyOptional({
    type: [String],
    description:
      'QCM : bonnes réponses, une fois la tentative corrigée et le quiz clôturé',
  })
  correctOptionIds?: string[];
}

/** Vue du formateur : tout, y compris les bonnes réponses et les notes provisoires. */
export class TeacherAttemptDto extends AttemptSummaryDto {
  @ApiProperty()
  learnerId: string;

  @ApiProperty({ type: [TeacherAnswerDto] })
  answers: TeacherAnswerDto[];

  static from(attempt: AttemptDocument, quiz: QuizDocument): TeacherAttemptDto {
    return {
      ...toAttemptSummary(attempt, attempt.quizId.toString()),
      learnerId: attempt.learnerId.toString(),
      answers: attempt.answers.map((answer) => ({
        question: TeacherQuestionDto.from(questionOf(quiz, answer)),
        ...content(answer),
        awardedPoints: answer.awardedPoints,
        comment: answer.comment,
      })),
    };
  }
}

/** Vue de l'apprenant : ses notes si elles sont finales, les bonnes réponses après clôture. */
export class LearnerAttemptDto extends AttemptSummaryDto {
  @ApiProperty({ type: [LearnerAnswerDto] })
  answers: LearnerAnswerDto[];

  static from(attempt: AttemptDocument, quiz: QuizDocument): LearnerAttemptDto {
    const isGraded = attempt.status === AttemptStatus.GRADED;
    const showCorrect = isGraded && quiz.status === QuizStatus.CLOSED;

    return {
      ...toAttemptSummary(attempt, attempt.quizId.toString()),
      answers: attempt.answers.map((answer) => {
        const question = questionOf(quiz, answer);
        return {
          question: LearnerQuestionDto.from(question),
          ...content(answer),
          awardedPoints: isGraded ? answer.awardedPoints : undefined,
          comment: isGraded ? answer.comment : undefined,
          correctOptionIds: showCorrect
            ? correctOptionIds(question)
            : undefined,
        };
      }),
    };
  }
}

function content({ selectedOptionIds, text }: Answer) {
  return {
    selectedOptionIds: selectedOptionIds.map((id) => id.toString()),
    text,
  };
}

function correctOptionIds({ type, options }: Question): string[] | undefined {
  if (type !== QuestionType.QCM) return undefined;
  return options
    .filter(({ isCorrect }) => isCorrect)
    .map(({ _id }) => _id.toString());
}

/** Toujours trouvée : le contenu d'un quiz est figé avant la première tentative. */
function questionOf(quiz: QuizDocument, answer: Answer): Question {
  const question = quiz.questions.find(({ _id }) =>
    _id.equals(answer.questionId),
  );
  if (!question)
    throw new Error(`Question ${answer.questionId.toString()} absente du quiz`);
  return question;
}
