import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsMongoId,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Trim } from '../../common/transforms/trim.js';

export class SubmitAnswerDto {
  @ApiProperty({ example: '665f1c2e8b3e4a0012345678' })
  @IsMongoId()
  questionId: string;

  @ApiPropertyOptional({
    type: [String],
    example: ['665f1c2e8b3e4a0012345679'],
    description: 'QCM : identifiants des propositions choisies',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsMongoId({ each: true })
  selectedOptionIds?: string[];

  @ApiPropertyOptional({
    description: 'Explain : réponse libre',
    maxLength: 10000,
  })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(10000)
  text?: string;
}

/** Les règles entre réponses et questions sont dans answer-rules.ts. */
export class SubmitAttemptDto {
  @ApiProperty({
    type: [SubmitAnswerDto],
    description: 'Une réponse par question du quiz',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SubmitAnswerDto)
  answers: SubmitAnswerDto[];
}
