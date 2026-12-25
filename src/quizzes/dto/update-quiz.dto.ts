import { PartialType } from '@nestjs/swagger';
import { CreateQuizDto } from './create-quiz.dto.js';

/** Mêmes règles que la création, mais un champ omis reste inchangé. */
export class UpdateQuizDto extends PartialType(CreateQuizDto, {
  skipNullProperties: false,
}) {}
