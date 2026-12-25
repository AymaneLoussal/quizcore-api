import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ChoiceMode } from '../enums/choice-mode.enum.js';
import { QuestionType } from '../enums/question-type.enum.js';
import type { Question } from '../schemas/question.schema.js';
import type { QuizDocument } from '../schemas/quiz.schema.js';
import { QuizSummaryDto } from './quiz-summary.dto.js';

class LearnerOptionDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  text: string;
}

/**
 * Question telle que l'apprenant la voit avant de répondre. Les champs autorisés sont
 * listés un par un : ni isCorrect ni gradingInstructions ne peuvent s'y glisser.
 */
export class LearnerQuestionDto {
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

  @ApiProperty({ type: [LearnerOptionDto] })
  options: LearnerOptionDto[];

  static from(question: Question): LearnerQuestionDto {
    return {
      id: question._id.toString(),
      type: question.type,
      statement: question.statement,
      points: question.points,
      choiceMode: question.choiceMode,
      options: question.options.map(({ _id, text }) => ({
        id: _id.toString(),
        text,
      })),
    };
  }
}

export class LearnerQuizDto extends QuizSummaryDto {
  @ApiProperty({ type: [LearnerQuestionDto] })
  questions: LearnerQuestionDto[];

  static override from(quiz: QuizDocument): LearnerQuizDto {
    return {
      ...QuizSummaryDto.from(quiz),
      questions: quiz.questions.map((question) =>
        LearnerQuestionDto.from(question),
      ),
    };
  }
}
