import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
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
import { CreateInvitationDto } from './dto/create-invitation.dto.js';
import {
  ReceivedInvitationDto,
  SentInvitationDto,
} from './dto/invitation-response.dto.js';
import { InvitationsService } from './invitations.service.js';

@ApiTags('Invitations')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Jeton absent, invalide ou expiré' })
@Controller()
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Post('classes/:classId/invitations')
  @Roles(UserRole.TEACHER)
  @ApiOperation({ summary: 'Inviter un apprenant par e-mail (propriétaire)' })
  @ApiParam({ name: 'classId', type: String })
  @ApiCreatedResponse({ type: SentInvitationDto })
  @ApiBadRequestResponse({ description: 'E-mail ou identifiant invalide' })
  @ApiForbiddenResponse({ description: 'Classe d’un autre formateur' })
  @ApiNotFoundResponse({
    description: 'Classe ou compte apprenant introuvable',
  })
  @ApiConflictResponse({ description: 'Déjà membre ou déjà invité' })
  invite(
    @CurrentUser() user: AuthenticatedUser,
    @Param('classId', ParseObjectIdPipe) classId: Types.ObjectId,
    @Body() dto: CreateInvitationDto,
  ): Promise<SentInvitationDto> {
    return this.invitationsService.invite(classId, user.id, dto.email);
  }

  @Get('classes/:classId/invitations')
  @Roles(UserRole.TEACHER)
  @ApiOperation({ summary: 'Lister les invitations envoyées (propriétaire)' })
  @ApiParam({ name: 'classId', type: String })
  @ApiOkResponse({ type: [SentInvitationDto] })
  @ApiBadRequestResponse({ description: 'Identifiant mal formé' })
  @ApiForbiddenResponse({ description: 'Classe d’un autre formateur' })
  @ApiNotFoundResponse({ description: 'Classe introuvable' })
  findSent(
    @CurrentUser() user: AuthenticatedUser,
    @Param('classId', ParseObjectIdPipe) classId: Types.ObjectId,
  ): Promise<SentInvitationDto[]> {
    return this.invitationsService.findSent(classId, user.id);
  }

  @Get('invitations/me')
  @Roles(UserRole.LEARNER)
  @ApiOperation({ summary: 'Lister ses invitations reçues (apprenant)' })
  @ApiOkResponse({ type: [ReceivedInvitationDto] })
  @ApiForbiddenResponse({ description: 'Réservé aux apprenants' })
  findReceived(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ReceivedInvitationDto[]> {
    return this.invitationsService.findReceived(user.id);
  }

  @Patch('invitations/:invitationId/accept')
  @Roles(UserRole.LEARNER)
  @ApiOperation({
    summary: 'Accepter une invitation et rejoindre la classe (destinataire)',
  })
  @ApiParam({ name: 'invitationId', type: String })
  @ApiOkResponse({ type: ReceivedInvitationDto })
  @ApiBadRequestResponse({ description: 'Identifiant mal formé' })
  @ApiForbiddenResponse({
    description: 'Invitation destinée à un autre apprenant',
  })
  @ApiNotFoundResponse({ description: 'Invitation introuvable' })
  @ApiConflictResponse({ description: 'Invitation déjà traitée' })
  accept(
    @CurrentUser() user: AuthenticatedUser,
    @Param('invitationId', ParseObjectIdPipe) invitationId: Types.ObjectId,
  ): Promise<ReceivedInvitationDto> {
    return this.invitationsService.accept(invitationId, user.id);
  }

  @Patch('invitations/:invitationId/refuse')
  @Roles(UserRole.LEARNER)
  @ApiOperation({ summary: 'Refuser une invitation (destinataire)' })
  @ApiParam({ name: 'invitationId', type: String })
  @ApiOkResponse({ type: ReceivedInvitationDto })
  @ApiBadRequestResponse({ description: 'Identifiant mal formé' })
  @ApiForbiddenResponse({
    description: 'Invitation destinée à un autre apprenant',
  })
  @ApiNotFoundResponse({ description: 'Invitation introuvable' })
  @ApiConflictResponse({ description: 'Invitation déjà traitée' })
  refuse(
    @CurrentUser() user: AuthenticatedUser,
    @Param('invitationId', ParseObjectIdPipe) invitationId: Types.ObjectId,
  ): Promise<ReceivedInvitationDto> {
    return this.invitationsService.refuse(invitationId, user.id);
  }
}
