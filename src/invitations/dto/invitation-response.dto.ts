import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { Types } from 'mongoose';
import { InvitationStatus } from '../enums/invitation-status.enum.js';

class InvitationResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: InvitationStatus })
  status: InvitationStatus;

  @ApiProperty()
  createdAt: Date;

  @ApiPropertyOptional()
  respondedAt?: Date;
}

class InvitedLearnerDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  email: string;
}

class InvitingClassDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  teacherName: string;
}

/** Vue du formateur : qui a été invité. */
export class SentInvitationDto extends InvitationResponseDto {
  @ApiProperty({ type: InvitedLearnerDto })
  learner: InvitedLearnerDto;
}

/** Vue de l'apprenant : quelle classe l'invite. */
export class ReceivedInvitationDto extends InvitationResponseDto {
  @ApiProperty({ type: InvitingClassDto })
  classroom: InvitingClassDto;
}

/** Champs communs aux deux vues. */
export function toInvitationResponse(invitation: {
  _id: Types.ObjectId;
  status: InvitationStatus;
  createdAt: Date;
  respondedAt?: Date;
}) {
  return {
    id: invitation._id.toString(),
    status: invitation.status,
    createdAt: invitation.createdAt,
    respondedAt: invitation.respondedAt,
  };
}
