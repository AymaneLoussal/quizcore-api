import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AttemptStatus } from '../enums/attempt-status.enum.js';
import type { Attempt } from '../schemas/attempt.schema.js';

/** Champs communs. Le total et le pourcentage n'existent qu'une fois la note finale calculée. */
export class AttemptSummaryDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  quizId: string;

  @ApiProperty({ enum: AttemptStatus })
  status: AttemptStatus;

  @ApiProperty()
  maxPoints: number;

  @ApiPropertyOptional()
  totalPoints?: number;

  @ApiPropertyOptional({ example: 60 })
  percentage?: number;

  @ApiProperty()
  submittedAt: Date;

  @ApiPropertyOptional()
  finalizedAt?: Date;
}

class AttemptLearnerDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  email: string;
}

/** Ligne de la liste du formateur. */
export class ReceivedAttemptDto extends AttemptSummaryDto {
  @ApiProperty({ type: AttemptLearnerDto })
  learner: AttemptLearnerDto;
}

/** Ligne de la liste de l'apprenant. */
export class MyAttemptDto extends AttemptSummaryDto {
  @ApiProperty()
  quizTitle: string;
}

export function toAttemptSummary(
  attempt: Omit<Attempt, 'quizId' | 'learnerId'> & { id?: string },
  quizId: string,
) {
  return {
    id: attempt.id ?? '',
    quizId,
    status: attempt.status,
    maxPoints: attempt.maxPoints,
    totalPoints: attempt.totalPoints,
    percentage: attempt.percentage,
    submittedAt: attempt.submittedAt,
    finalizedAt: attempt.finalizedAt,
  };
}
