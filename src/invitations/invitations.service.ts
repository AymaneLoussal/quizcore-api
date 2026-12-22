import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { UsersService } from '../users/users.service.js';
import { ClassesService } from '../classes/classes.service.js';
import { Invitation } from './schemas/invitation.schema.js';

/** Envoi, acceptation et refus des invitations internes. */
@Injectable()
export class InvitationsService {
  constructor(
    @InjectModel(Invitation.name)
    private readonly invitationModel: Model<Invitation>,
    private readonly usersService: UsersService,
    private readonly classesService: ClassesService,
  ) {}
}
