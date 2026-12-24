import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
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
import { ClassesService } from './classes.service.js';
import { ClassResponseDto } from './dto/class-response.dto.js';
import { CreateClassDto } from './dto/create-class.dto.js';
import { MemberResponseDto } from './dto/member-response.dto.js';
import { UpdateClassDto } from './dto/update-class.dto.js';

@ApiTags('Classes')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Jeton absent, invalide ou expiré' })
@Controller('classes')
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Post()
  @Roles(UserRole.TEACHER)
  @ApiOperation({ summary: 'Créer une classe (formateur)' })
  @ApiCreatedResponse({ type: ClassResponseDto })
  @ApiBadRequestResponse({ description: 'Champ absent, invalide ou inconnu' })
  @ApiForbiddenResponse({ description: 'Réservé aux formateurs' })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateClassDto,
  ): Promise<ClassResponseDto> {
    return ClassResponseDto.from(
      await this.classesService.create(user.id, dto),
    );
  }

  @Get()
  @ApiOperation({
    summary: 'Lister ses classes, créées ou rejointes selon le rôle',
  })
  @ApiOkResponse({ type: [ClassResponseDto] })
  async findAll(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ClassResponseDto[]> {
    const classrooms = await this.classesService.findAllFor(user);
    return classrooms.map((classroom) => ClassResponseDto.from(classroom));
  }

  @Get(':classId')
  @ApiOperation({ summary: 'Consulter une classe (propriétaire ou membre)' })
  @ApiParam({ name: 'classId', type: String })
  @ApiOkResponse({ type: ClassResponseDto })
  @ApiBadRequestResponse({ description: 'Identifiant mal formé' })
  @ApiForbiddenResponse({ description: 'Ni propriétaire ni membre' })
  @ApiNotFoundResponse({ description: 'Classe introuvable' })
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('classId', ParseObjectIdPipe) classId: Types.ObjectId,
  ): Promise<ClassResponseDto> {
    return ClassResponseDto.from(
      await this.classesService.findAccessible(classId, user),
    );
  }

  @Patch(':classId')
  @Roles(UserRole.TEACHER)
  @ApiOperation({ summary: 'Modifier le nom ou la description (propriétaire)' })
  @ApiParam({ name: 'classId', type: String })
  @ApiOkResponse({ type: ClassResponseDto })
  @ApiBadRequestResponse({ description: 'Champ ou identifiant invalide' })
  @ApiForbiddenResponse({ description: 'Classe d’un autre formateur' })
  @ApiNotFoundResponse({ description: 'Classe introuvable' })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('classId', ParseObjectIdPipe) classId: Types.ObjectId,
    @Body() dto: UpdateClassDto,
  ): Promise<ClassResponseDto> {
    return ClassResponseDto.from(
      await this.classesService.update(classId, user.id, dto),
    );
  }

  @Get(':classId/members')
  @Roles(UserRole.TEACHER)
  @ApiOperation({ summary: 'Lister les membres (propriétaire)' })
  @ApiParam({ name: 'classId', type: String })
  @ApiOkResponse({ type: [MemberResponseDto] })
  @ApiBadRequestResponse({ description: 'Identifiant mal formé' })
  @ApiForbiddenResponse({ description: 'Classe d’un autre formateur' })
  @ApiNotFoundResponse({ description: 'Classe introuvable' })
  findMembers(
    @CurrentUser() user: AuthenticatedUser,
    @Param('classId', ParseObjectIdPipe) classId: Types.ObjectId,
  ): Promise<MemberResponseDto[]> {
    return this.classesService.findMembers(classId, user.id);
  }
}
