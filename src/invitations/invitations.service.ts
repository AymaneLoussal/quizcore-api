import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ClassesService } from '../classes/classes.service.js';
import type { ClassroomDocument } from '../classes/schemas/classroom.schema.js';
import { isDuplicateKeyError } from '../common/filters/is-duplicate-key-error.js';
import type { UserDocument } from '../users/schemas/user.schema.js';
import { UsersService } from '../users/users.service.js';
import {
  type ReceivedInvitationDto,
  type SentInvitationDto,
  toInvitationResponse,
} from './dto/invitation-response.dto.js';
import { InvitationStatus } from './enums/invitation-status.enum.js';
import {
  Invitation,
  type InvitationDocument,
} from './schemas/invitation.schema.js';

type Answer = InvitationStatus.ACCEPTED | InvitationStatus.REFUSED;
type ClassroomWithTeacher = Omit<ClassroomDocument, 'teacherId'> & {
  teacherId: UserDocument;
};

/** Envoi, acceptation et refus des invitations internes. */
@Injectable()
export class InvitationsService {
  constructor(
    @InjectModel(Invitation.name)
    private readonly invitationModel: Model<Invitation>,
    private readonly usersService: UsersService,
    private readonly classesService: ClassesService,
  ) {}

  async invite(
    classId: Types.ObjectId,
    teacherId: string,
    email: string,
  ): Promise<SentInvitationDto> {
    await this.classesService.findOwned(classId, teacherId);

    const learner = await this.usersService.findLearnerByEmail(email);
    if (!learner)
      throw new NotFoundException('Aucun compte apprenant avec cet e-mail');
    if (await this.classesService.isMember(classId, learner._id)) {
      throw new ConflictException('Cet apprenant est déjà membre de la classe');
    }

    try {
      const invitation = await this.invitationModel.create({
        classId,
        learnerId: learner._id,
      });
      return this.toSent(invitation, learner);
    } catch (error) {
      // L'index unique partiel n'autorise qu'une demande en attente par couple.
      if (isDuplicateKeyError(error)) {
        throw new ConflictException(
          'Une invitation est déjà en attente pour cet apprenant',
        );
      }
      throw error;
    }
  }

  async findSent(
    classId: Types.ObjectId,
    teacherId: string,
  ): Promise<SentInvitationDto[]> {
    await this.classesService.findOwned(classId, teacherId);
    const invitations = await this.invitationModel
      .find({ classId })
      .sort({ createdAt: -1 })
      .populate<{ learnerId: UserDocument }>('learnerId')
      .exec();
    return invitations.map((invitation) =>
      this.toSent(invitation, invitation.learnerId),
    );
  }

  async findReceived(learnerId: string): Promise<ReceivedInvitationDto[]> {
    const invitations = await this.invitationModel
      .find({ learnerId: new Types.ObjectId(learnerId) })
      .sort({ createdAt: -1 })
      .exec();
    return Promise.all(
      invitations.map((invitation) => this.toReceived(invitation)),
    );
  }

  async accept(
    invitationId: Types.ObjectId,
    learnerId: string,
  ): Promise<ReceivedInvitationDto> {
    const invitation = await this.answer(
      invitationId,
      learnerId,
      InvitationStatus.ACCEPTED,
    );
    await this.classesService.addMember(
      invitation.classId,
      invitation.learnerId,
    );
    return this.toReceived(invitation);
  }

  async refuse(
    invitationId: Types.ObjectId,
    learnerId: string,
  ): Promise<ReceivedInvitationDto> {
    return this.toReceived(
      await this.answer(invitationId, learnerId, InvitationStatus.REFUSED),
    );
  }

  /**
   * Change le statut en une seule opération, seulement si la demande est en attente
   * et destinée à cet apprenant. De deux clics simultanés, un seul réussit.
   */
  private async answer(
    invitationId: Types.ObjectId,
    learnerId: string,
    status: Answer,
  ): Promise<InvitationDocument> {
    const updated = await this.invitationModel
      .findOneAndUpdate(
        {
          _id: invitationId,
          learnerId: new Types.ObjectId(learnerId),
          status: InvitationStatus.PENDING,
        },
        { status, respondedAt: new Date() },
        { returnDocument: 'after' },
      )
      .exec();
    if (updated) return updated;

    // Rien n'a été modifié : on cherche pourquoi, pour répondre 404, 403 ou 409.
    const invitation = await this.invitationModel.findById(invitationId).exec();
    if (!invitation) throw new NotFoundException('Invitation introuvable');
    if (!invitation.learnerId.equals(learnerId)) {
      throw new ForbiddenException('Cette invitation ne vous est pas destinée');
    }
    throw new ConflictException('Cette invitation a déjà reçu une réponse');
  }

  private toSent(
    invitation: Parameters<typeof toInvitationResponse>[0],
    learner: UserDocument,
  ): SentInvitationDto {
    return {
      ...toInvitationResponse(invitation),
      learner: { id: learner.id, name: learner.name, email: learner.email },
    };
  }

  private async toReceived(
    invitation: InvitationDocument,
  ): Promise<ReceivedInvitationDto> {
    const { classId: classroom } = await invitation.populate<{
      classId: ClassroomWithTeacher;
    }>({
      path: 'classId',
      populate: { path: 'teacherId' },
    });
    return {
      ...toInvitationResponse(invitation),
      classroom: {
        id: classroom.id,
        name: classroom.name,
        teacherName: classroom.teacherId.name,
      },
    };
  }
}
