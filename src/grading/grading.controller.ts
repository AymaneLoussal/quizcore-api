import { Body, Controller, Param, Patch } from '@nestjs/common';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Types } from 'mongoose';
import { TeacherAttemptDto } from '../attempts/dto/attempt-detail.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import { GradeAnswerDto } from './dto/grade-answer.dto.js';
import { GradingService } from './grading.service.js';

@ApiTags('Correction')
@ApiBearerAuth()
@Controller('attempts/:attemptId/answers/:questionId/grade')
export class GradingController {
  constructor(private readonly gradingService: GradingService) {}

  @Patch()
  @Roles(UserRole.TEACHER)
  @ApiOperation({ summary: 'Noter une réponse Explain (propriétaire)' })
  @ApiParam({ name: 'attemptId', type: String })
  @ApiParam({ name: 'questionId', type: String })
  @ApiOkResponse({ type: TeacherAttemptDto })
  @ApiBadRequestResponse({ description: 'Note hors barème, ou question QCM' })
  @ApiUnauthorizedResponse({ description: 'Jeton absent, invalide ou expiré' })
  @ApiForbiddenResponse({ description: 'Quiz d’un autre formateur' })
  @ApiNotFoundResponse({ description: 'Tentative ou question introuvable' })
  @ApiConflictResponse({ description: 'Note finale déjà calculée' })
  grade(
    @CurrentUser() user: AuthenticatedUser,
    @Param('attemptId', ParseObjectIdPipe) attemptId: Types.ObjectId,
    @Param('questionId', ParseObjectIdPipe) questionId: Types.ObjectId,
    @Body() dto: GradeAnswerDto,
  ): Promise<TeacherAttemptDto> {
    return this.gradingService.gradeAnswer(attemptId, questionId, user.id, dto);
  }
}
