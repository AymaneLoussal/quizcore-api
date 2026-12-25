import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { QuizStatus } from '../enums/quiz-status.enum.js';
import { sumPoints } from '../points.js';
import type { QuizDocument } from '../schemas/quiz.schema.js';

/** Quiz sans ses questions : utilisable pour les deux rôles. */
export class QuizSummaryDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  classId: string;

  @ApiProperty()
  title: string;

  @ApiPropertyOptional()
  description?: string;

  @ApiProperty({ enum: QuizStatus })
  status: QuizStatus;

  @ApiProperty()
  questionCount: number;

  @ApiProperty({ description: 'Somme des barèmes' })
  maxPoints: number;

  @ApiProperty()
  createdAt: Date;

  @ApiPropertyOptional()
  publishedAt?: Date;

  @ApiPropertyOptional()
  closedAt?: Date;

  static from(quiz: QuizDocument): QuizSummaryDto {
    return {
      id: quiz.id,
      classId: quiz.classId.toString(),
      title: quiz.title,
      description: quiz.description,
      status: quiz.status,
      questionCount: quiz.questions.length,
      maxPoints: sumPoints(quiz.questions.map((question) => question.points)),
      createdAt: quiz.createdAt,
      publishedAt: quiz.publishedAt,
      closedAt: quiz.closedAt,
    };
  }
}
