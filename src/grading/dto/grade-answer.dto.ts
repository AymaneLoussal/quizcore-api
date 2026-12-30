import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { Trim } from '../../common/transforms/trim.js';

export class GradeAnswerDto {
  @ApiProperty({
    example: 4,
    description: 'De 0 au barème de la question, 2 décimales au plus',
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  points: number;

  @ApiPropertyOptional({
    example: 'Bon exemple, définition à préciser.',
    maxLength: 2000,
  })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  comment?: string;
}
