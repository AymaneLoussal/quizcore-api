import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import {
  type HydratedDocument,
  Schema as MongooseSchema,
  type Types,
} from 'mongoose';
import { Classroom } from '../../classes/schemas/classroom.schema.js';
import { User } from '../../users/schemas/user.schema.js';
import { InvitationStatus } from '../enums/invitation-status.enum.js';

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class Invitation {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: Classroom.name,
    required: true,
  })
  classId: Types.ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: User.name,
    required: true,
    index: true,
  })
  learnerId: Types.ObjectId;

  @Prop({
    type: String,
    required: true,
    enum: InvitationStatus,
    default: InvitationStatus.PENDING,
  })
  status: InvitationStatus;

  createdAt: Date;

  @Prop({ type: Date })
  respondedAt?: Date;
}

export type InvitationDocument = HydratedDocument<Invitation>;
export const InvitationSchema = SchemaFactory.createForClass(Invitation);

// Une seule demande en attente par couple classe/apprenant.
// L'index est partiel : après un refus, une nouvelle invitation reste possible.
InvitationSchema.index(
  { classId: 1, learnerId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: InvitationStatus.PENDING },
  },
);
