import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { ClassroomDocument } from '../schemas/classroom.schema.js';

export class ClassResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional()
  description?: string;

  @ApiProperty({ example: 'K7PWX3', description: 'Généré par l’API' })
  code: string;

  @ApiProperty()
  teacherId: string;

  @ApiProperty()
  createdAt: Date;

  static from(classroom: ClassroomDocument): ClassResponseDto {
    return {
      id: classroom.id,
      name: classroom.name,
      description: classroom.description,
      code: classroom.code,
      teacherId: classroom.teacherId.toString(),
      createdAt: classroom.createdAt,
    };
  }
}
