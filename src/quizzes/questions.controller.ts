import {
  Body,
  Controller,
  Delete,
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
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Types } from 'mongoose';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import { CreateQuestionDto } from './dto/create-question.dto.js';
import { TeacherQuestionDto } from './dto/teacher-quiz.dto.js';
import { UpdateQuestionDto } from './dto/update-question.dto.js';
import { QuestionsService } from './questions.service.js';

@ApiTags('Questions')
@ApiBearerAuth()
@ApiParam({ name: 'quizId', type: String })
@ApiBadRequestResponse({ description: 'Question ou identifiant invalide' })
@ApiUnauthorizedResponse({ description: 'Jeton absent, invalide ou expiré' })
@ApiForbiddenResponse({
  description: 'Mauvais rôle, ou quiz d’un autre formateur',
})
@ApiNotFoundResponse({ description: 'Quiz ou question introuvable' })
@ApiConflictResponse({ description: 'Quiz déjà publié ou clôturé' })
@Roles(UserRole.TEACHER)
@Controller('quizzes/:quizId/questions')
export class QuestionsController {
  constructor(private readonly questionsService: QuestionsService) {}

  @Post()
  @ApiOperation({
    summary: 'Ajouter une question QCM ou Explain à un brouillon',
  })
  @ApiCreatedResponse({ type: TeacherQuestionDto })
  async add(
    @CurrentUser() user: AuthenticatedUser,
    @Param('quizId', ParseObjectIdPipe) quizId: Types.ObjectId,
    @Body() dto: CreateQuestionDto,
  ): Promise<TeacherQuestionDto> {
    return TeacherQuestionDto.from(
      await this.questionsService.add(quizId, user.id, dto),
    );
  }

  @Patch(':questionId')
  @ApiOperation({ summary: 'Modifier une question d’un brouillon' })
  @ApiParam({ name: 'questionId', type: String })
  @ApiOkResponse({ type: TeacherQuestionDto })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('quizId', ParseObjectIdPipe) quizId: Types.ObjectId,
    @Param('questionId', ParseObjectIdPipe) questionId: Types.ObjectId,
    @Body() dto: UpdateQuestionDto,
  ): Promise<TeacherQuestionDto> {
    return TeacherQuestionDto.from(
      await this.questionsService.update(quizId, questionId, user.id, dto),
    );
  }

  @Delete(':questionId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Retirer une question d’un brouillon' })
  @ApiParam({ name: 'questionId', type: String })
  @ApiNoContentResponse()
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('quizId', ParseObjectIdPipe) quizId: Types.ObjectId,
    @Param('questionId', ParseObjectIdPipe) questionId: Types.ObjectId,
  ): Promise<void> {
    return this.questionsService.remove(quizId, questionId, user.id);
  }
}
