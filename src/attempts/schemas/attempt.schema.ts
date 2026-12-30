import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import {
  type HydratedDocument,
  Schema as MongooseSchema,
  type Types,
} from 'mongoose';
import { Quiz } from '../../quizzes/schemas/quiz.schema.js';
import { User } from '../../users/schemas/user.schema.js';
import { AttemptStatus } from '../enums/attempt-status.enum.js';

/** Réponse à une question, imbriquée dans la tentative. */
@Schema({ _id: false })
export class Answer {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  questionId: Types.ObjectId;

  /** QCM uniquement. */
  @Prop({ type: [MongooseSchema.Types.ObjectId], default: [] })
  selectedOptionIds: Types.ObjectId[];

  /** Explain uniquement. */
  @Prop({ type: String })
  text?: string;

  /** Absent tant que la réponse n'est pas notée. */
  @Prop({ type: Number, min: 0 })
  awardedPoints?: number;

  @Prop({ type: String, trim: true })
  comment?: string;
}

export const AnswerSchema = SchemaFactory.createForClass(Answer);

// optimisticConcurrency : deux corrections simultanées ne s'écrasent pas.
@Schema({
  timestamps: { createdAt: 'submittedAt', updatedAt: false },
  optimisticConcurrency: true,
})
export class Attempt {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: Quiz.name, required: true })
  quizId: Types.ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: User.name,
    required: true,
    index: true,
  })
  learnerId: Types.ObjectId;

  @Prop({ type: String, required: true, enum: AttemptStatus })
  status: AttemptStatus;

  @Prop({ type: [AnswerSchema], default: [] })
  answers: Answer[];

  @Prop({ type: Number, required: true })
  maxPoints: number;

  /** Calculés seulement quand toutes les réponses sont notées. */
  @Prop({ type: Number })
  totalPoints?: number;

  @Prop({ type: Number })
  percentage?: number;

  submittedAt: Date;

  @Prop({ type: Date })
  finalizedAt?: Date;
}

export type AttemptDocument = HydratedDocument<Attempt>;
export const AttemptSchema = SchemaFactory.createForClass(Attempt);

// Une seule tentative par apprenant et par quiz.
AttemptSchema.index({ quizId: 1, learnerId: 1 }, { unique: true });
