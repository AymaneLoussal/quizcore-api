import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import {
  type HydratedDocument,
  Schema as MongooseSchema,
  type Types,
} from 'mongoose';
import { User } from '../../users/schemas/user.schema.js';
import { Classroom } from './classroom.schema.js';

/** Inscription d'un apprenant dans une classe. */
@Schema({ timestamps: { createdAt: 'joinedAt', updatedAt: false } })
export class Membership {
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

  joinedAt: Date;
}

export type MembershipDocument = HydratedDocument<Membership>;
export const MembershipSchema = SchemaFactory.createForClass(Membership);

// Aucune double inscription.
MembershipSchema.index({ classId: 1, learnerId: 1 }, { unique: true });
