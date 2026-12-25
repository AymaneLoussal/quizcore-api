import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { Trim } from '../../common/transforms/trim.js';

export class CreateQuizDto {
  @ApiProperty({ example: 'Bases de NestJS', minLength: 2, maxLength: 150 })
  @Trim()
  @IsString()
  @Length(2, 150)
  title: string;

  @ApiPropertyOptional({ example: 'Modules et injection', maxLength: 1000 })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;
}
