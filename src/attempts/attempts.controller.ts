import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiExtraModels,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
  getSchemaPath,
} from '@nestjs/swagger';
import { Types } from 'mongoose';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import { AttemptsService } from './attempts.service.js';
import {
  LearnerAttemptDto,
  TeacherAttemptDto,
} from './dto/attempt-detail.dto.js';
import { MyAttemptDto, ReceivedAttemptDto } from './dto/attempt-summary.dto.js';
import { SubmitAttemptDto } from './dto/submit-attempt.dto.js';

@ApiTags('Tentatives')
@ApiBearerAuth()
@ApiExtraModels(LearnerAttemptDto, TeacherAttemptDto)
@ApiUnauthorizedResponse({ description: 'Jeton absent, invalide ou expiré' })
@Controller()
export class AttemptsController {
  constructor(private readonly attemptsService: AttemptsService) {}

  @Post('quizzes/:quizId/attempts')
  @Roles(UserRole.LEARNER)
  @ApiOperation({
    summary: 'Soumettre toutes ses réponses, une seule fois (membre)',
  })
  @ApiParam({ name: 'quizId', type: String })
  @ApiCreatedResponse({ type: LearnerAttemptDto })
  @ApiBadRequestResponse({
    description: 'Réponse manquante, en double ou invalide',
  })
  @ApiForbiddenResponse({ description: 'Réservé aux membres de la classe' })
  @ApiNotFoundResponse({ description: 'Quiz introuvable' })
  @ApiConflictResponse({ description: 'Déjà soumis, ou quiz non publié' })
  submit(
    @CurrentUser() user: AuthenticatedUser,
    @Param('quizId', ParseObjectIdPipe) quizId: Types.ObjectId,
    @Body() dto: SubmitAttemptDto,
  ): Promise<LearnerAttemptDto> {
    return this.attemptsService.submit(quizId, user, dto);
  }

  @Get('quizzes/:quizId/attempts')
  @Roles(UserRole.TEACHER)
  @ApiOperation({ summary: 'Lister les tentatives d’un quiz (propriétaire)' })
  @ApiParam({ name: 'quizId', type: String })
  @ApiOkResponse({ type: [ReceivedAttemptDto] })
  @ApiBadRequestResponse({ description: 'Identifiant mal formé' })
  @ApiForbiddenResponse({ description: 'Quiz d’un autre formateur' })
  @ApiNotFoundResponse({ description: 'Quiz introuvable' })
  findReceived(
    @CurrentUser() user: AuthenticatedUser,
    @Param('quizId', ParseObjectIdPipe) quizId: Types.ObjectId,
  ): Promise<ReceivedAttemptDto[]> {
    return this.attemptsService.findReceived(quizId, user.id);
  }

  // Déclarée avant attempts/:attemptId, sinon « me » serait lu comme un identifiant.
  @Get('attempts/me')
  @Roles(UserRole.LEARNER)
  @ApiOperation({
    summary: 'Lister ses tentatives, avec la note si elle est finale',
  })
  @ApiOkResponse({ type: [MyAttemptDto] })
  @ApiForbiddenResponse({ description: 'Réservé aux apprenants' })
  findMine(@CurrentUser() user: AuthenticatedUser): Promise<MyAttemptDto[]> {
    return this.attemptsService.findMine(user.id);
  }

  @Get('attempts/:attemptId')
  @ApiOperation({
    summary: 'Consulter une tentative (auteur ou propriétaire du quiz)',
  })
  @ApiParam({ name: 'attemptId', type: String })
  @ApiOkResponse({
    schema: {
      oneOf: [
        { $ref: getSchemaPath(LearnerAttemptDto) },
        { $ref: getSchemaPath(TeacherAttemptDto) },
      ],
    },
  })
  @ApiBadRequestResponse({ description: 'Identifiant mal formé' })
  @ApiForbiddenResponse({ description: 'Tentative d’un autre' })
  @ApiNotFoundResponse({ description: 'Tentative introuvable' })
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('attemptId', ParseObjectIdPipe) attemptId: Types.ObjectId,
  ): Promise<LearnerAttemptDto | TeacherAttemptDto> {
    return this.attemptsService.findOne(attemptId, user);
  }
}
