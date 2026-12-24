import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { Trim } from '../../common/transforms/trim.js';

export class CreateClassDto {
  @ApiProperty({
    example: 'Développement web 2A',
    minLength: 2,
    maxLength: 100,
  })
  @Trim()
  @IsString()
  @Length(2, 100)
  name: string;

  @ApiPropertyOptional({ example: 'Groupe du matin', maxLength: 500 })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}
