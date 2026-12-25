import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ChoiceMode } from '../enums/choice-mode.enum.js';
import { QuestionType } from '../enums/question-type.enum.js';
import type { Question } from '../schemas/question.schema.js';
import type { QuizDocument } from '../schemas/quiz.schema.js';
import { QuizSummaryDto } from './quiz-summary.dto.js';

class TeacherOptionDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  text: string;

  @ApiProperty()
  isCorrect: boolean;
}

/** Question complète, avec les bonnes réponses : réservée au formateur. */
export class TeacherQuestionDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: QuestionType })
  type: QuestionType;

  @ApiProperty()
  statement: string;

  @ApiProperty()
  points: number;

  @ApiPropertyOptional({ enum: ChoiceMode })
  choiceMode?: ChoiceMode;

  @ApiProperty({ type: [TeacherOptionDto] })
  options: TeacherOptionDto[];

  @ApiPropertyOptional()
  gradingInstructions?: string;

  static from(question: Question): TeacherQuestionDto {
    return {
      id: question._id.toString(),
      type: question.type,
      statement: question.statement,
      points: question.points,
      choiceMode: question.choiceMode,
      options: question.options.map(({ _id, text, isCorrect }) => ({
        id: _id.toString(),
        text,
        isCorrect,
      })),
      gradingInstructions: question.gradingInstructions,
    };
  }
}

export class TeacherQuizDto extends QuizSummaryDto {
  @ApiProperty({ type: [TeacherQuestionDto] })
  questions: TeacherQuestionDto[];

  static override from(quiz: QuizDocument): TeacherQuizDto {
    return {
      ...QuizSummaryDto.from(quiz),
      questions: quiz.questions.map((question) =>
        TeacherQuestionDto.from(question),
      ),
    };
  }
}
