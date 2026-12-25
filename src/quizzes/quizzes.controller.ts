import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiExtraModels,
  ApiForbiddenResponse,
  ApiNoContentResponse,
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
import { CreateQuizDto } from './dto/create-quiz.dto.js';
import { LearnerQuizDto } from './dto/learner-quiz.dto.js';
import { QuizSummaryDto } from './dto/quiz-summary.dto.js';
import { TeacherQuizDto } from './dto/teacher-quiz.dto.js';
import { UpdateQuizDto } from './dto/update-quiz.dto.js';
import { QuizzesService } from './quizzes.service.js';

@ApiTags('Quiz')
@ApiBearerAuth()
@ApiExtraModels(TeacherQuizDto, LearnerQuizDto)
@ApiBadRequestResponse({ description: 'Champ ou identifiant invalide' })
@ApiUnauthorizedResponse({ description: 'Jeton absent, invalide ou expiré' })
@ApiForbiddenResponse({ description: 'Mauvais rôle, ou classe d’un autre' })
@ApiNotFoundResponse({ description: 'Classe ou quiz introuvable' })
@Controller()
export class QuizzesController {
  constructor(private readonly quizzesService: QuizzesService) {}

  @Post('classes/:classId/quizzes')
  @Roles(UserRole.TEACHER)
  @ApiOperation({ summary: 'Créer un quiz en brouillon (propriétaire)' })
  @ApiParam({ name: 'classId', type: String })
  @ApiCreatedResponse({ type: TeacherQuizDto })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('classId', ParseObjectIdPipe) classId: Types.ObjectId,
    @Body() dto: CreateQuizDto,
  ): Promise<TeacherQuizDto> {
    return TeacherQuizDto.from(
      await this.quizzesService.create(classId, user.id, dto),
    );
  }

  @Get('classes/:classId/quizzes')
  @ApiOperation({
    summary: 'Lister les quiz d’une classe ; l’apprenant voit les quiz publiés',
  })
  @ApiParam({ name: 'classId', type: String })
  @ApiOkResponse({ type: [QuizSummaryDto] })
  async findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Param('classId', ParseObjectIdPipe) classId: Types.ObjectId,
  ): Promise<QuizSummaryDto[]> {
    const quizzes = await this.quizzesService.findAllFor(classId, user);
    return quizzes.map((quiz) => QuizSummaryDto.from(quiz));
  }

  @Get('quizzes/:quizId')
  @ApiOperation({
    summary:
      'Consulter un quiz ; l’apprenant ne reçoit pas les bonnes réponses',
  })
  @ApiParam({ name: 'quizId', type: String })
  @ApiOkResponse({
    schema: {
      oneOf: [
        { $ref: getSchemaPath(TeacherQuizDto) },
        { $ref: getSchemaPath(LearnerQuizDto) },
      ],
    },
  })
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('quizId', ParseObjectIdPipe) quizId: Types.ObjectId,
  ): Promise<TeacherQuizDto | LearnerQuizDto> {
    const quiz = await this.quizzesService.findAccessible(quizId, user);
    return user.role === UserRole.TEACHER
      ? TeacherQuizDto.from(quiz)
      : LearnerQuizDto.from(quiz);
  }

  @Patch('quizzes/:quizId')
  @Roles(UserRole.TEACHER)
  @ApiOperation({
    summary: 'Modifier le titre ou la description d’un brouillon',
  })
  @ApiParam({ name: 'quizId', type: String })
  @ApiOkResponse({ type: TeacherQuizDto })
  @ApiConflictResponse({ description: 'Quiz déjà publié ou clôturé' })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('quizId', ParseObjectIdPipe) quizId: Types.ObjectId,
    @Body() dto: UpdateQuizDto,
  ): Promise<TeacherQuizDto> {
    return TeacherQuizDto.from(
      await this.quizzesService.update(quizId, user.id, dto),
    );
  }

  @Delete('quizzes/:quizId')
  @Roles(UserRole.TEACHER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Supprimer un brouillon' })
  @ApiParam({ name: 'quizId', type: String })
  @ApiNoContentResponse()
  @ApiConflictResponse({ description: 'Quiz déjà publié ou clôturé' })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('quizId', ParseObjectIdPipe) quizId: Types.ObjectId,
  ): Promise<void> {
    return this.quizzesService.remove(quizId, user.id);
  }

  @Patch('quizzes/:quizId/publish')
  @Roles(UserRole.TEACHER)
  @ApiOperation({ summary: 'Publier un brouillon et figer son contenu' })
  @ApiParam({ name: 'quizId', type: String })
  @ApiOkResponse({ type: TeacherQuizDto })
  @ApiConflictResponse({ description: 'Aucune question, ou quiz déjà publié' })
  async publish(
    @CurrentUser() user: AuthenticatedUser,
    @Param('quizId', ParseObjectIdPipe) quizId: Types.ObjectId,
  ): Promise<TeacherQuizDto> {
    return TeacherQuizDto.from(
      await this.quizzesService.publish(quizId, user.id),
    );
  }

  @Patch('quizzes/:quizId/close')
  @Roles(UserRole.TEACHER)
  @ApiOperation({ summary: 'Clôturer un quiz publié : plus aucune soumission' })
  @ApiParam({ name: 'quizId', type: String })
  @ApiOkResponse({ type: TeacherQuizDto })
  @ApiConflictResponse({ description: 'Le quiz n’est pas publié' })
  async close(
    @CurrentUser() user: AuthenticatedUser,
    @Param('quizId', ParseObjectIdPipe) quizId: Types.ObjectId,
  ): Promise<TeacherQuizDto> {
    return TeacherQuizDto.from(
      await this.quizzesService.close(quizId, user.id),
    );
  }
}
