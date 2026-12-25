import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateQuestionDto } from './create-question.dto.js';

/**
 * Un champ omis reste inchangé ; `options` remplace toute la liste.
 * Le type ne se modifie pas : il faut supprimer la question et en créer une autre.
 */
export class UpdateQuestionDto extends PartialType(
  OmitType(CreateQuestionDto, ['type'] as const),
  { skipNullProperties: false },
) {}
