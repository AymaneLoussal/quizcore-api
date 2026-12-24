import { PartialType } from '@nestjs/swagger';
import { CreateClassDto } from './create-class.dto.js';

/** Mêmes règles que la création, mais un champ omis reste inchangé. Un nom null est refusé. */
export class UpdateClassDto extends PartialType(CreateClassDto, {
  skipNullProperties: false,
}) {}
