import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Length,
  Max,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Trim } from '../../common/transforms/trim.js';
import { ChoiceMode } from '../enums/choice-mode.enum.js';
import { QuestionType } from '../enums/question-type.enum.js';

export class OptionDto {
  @ApiProperty({ example: 'Un provider' })
  @Trim()
  @IsString()
  @Length(1, 500)
  text: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  isCorrect: boolean;
}

/**
 * Contrôle chaque champ séparément. Les règles entre champs (nombre de bonnes
 * réponses, champs interdits selon le type) sont dans question-rules.ts.
 */
export class CreateQuestionDto {
  @ApiProperty({ enum: QuestionType, example: QuestionType.QCM })
  @IsEnum(QuestionType)
  type: QuestionType;

  @ApiProperty({ example: 'Que décore @Injectable() ?' })
  @Trim()
  @IsString()
  @Length(1, 2000)
  statement: string;

  @ApiProperty({
    example: 2,
    description: 'Strictement positif, 2 décimales au plus',
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(1000)
  points: number;

  @ApiPropertyOptional({ enum: ChoiceMode, description: 'QCM : obligatoire' })
  @IsOptional()
  @IsEnum(ChoiceMode)
  choiceMode?: ChoiceMode;

  @ApiPropertyOptional({
    type: [OptionDto],
    description: 'QCM : au moins deux propositions distinctes',
    example: [
      { text: 'Un provider', isCorrect: true },
      { text: 'Une route', isCorrect: false },
    ],
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => OptionDto)
  options?: OptionDto[];

  @ApiPropertyOptional({
    description:
      'Explain : consignes de correction, visibles du formateur seulement',
  })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  gradingInstructions?: string;
}
