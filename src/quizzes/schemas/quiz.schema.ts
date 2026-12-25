import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import {
  type HydratedDocument,
  Schema as MongooseSchema,
  type Types,
} from 'mongoose';
import { Classroom } from '../../classes/schemas/classroom.schema.js';
import { QuizStatus } from '../enums/quiz-status.enum.js';
import { type Question, QuestionSchema } from './question.schema.js';

// optimisticConcurrency : refuse d'enregistrer un quiz modifié entre-temps par une autre requête.
@Schema({
  timestamps: { createdAt: true, updatedAt: false },
  optimisticConcurrency: true,
})
export class Quiz {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: Classroom.name,
    required: true,
    index: true,
  })
  classId: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true })
  title: string;

  @Prop({ type: String, trim: true })
  description?: string;

  @Prop({
    type: String,
    required: true,
    enum: QuizStatus,
    default: QuizStatus.DRAFT,
  })
  status: QuizStatus;

  @Prop({ type: [QuestionSchema], default: [] })
  questions: Question[];

  createdAt: Date;

  @Prop({ type: Date })
  publishedAt?: Date;

  @Prop({ type: Date })
  closedAt?: Date;
}

export type QuizDocument = HydratedDocument<Quiz>;
export const QuizSchema = SchemaFactory.createForClass(Quiz);
