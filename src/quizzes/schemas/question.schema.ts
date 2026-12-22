import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { Types } from 'mongoose';
import { ChoiceMode } from '../enums/choice-mode.enum.js';
import { QuestionType } from '../enums/question-type.enum.js';

/** Proposition d'un QCM, imbriquée dans la question. */
@Schema()
export class Option {
  _id: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true })
  text: string;

  /** Ne doit jamais être envoyé à un apprenant avant la soumission. */
  @Prop({ type: Boolean, required: true })
  isCorrect: boolean;
}

export const OptionSchema = SchemaFactory.createForClass(Option);

/** Question imbriquée dans le quiz : elle n'a pas de collection à elle. */
@Schema()
export class Question {
  _id: Types.ObjectId;

  @Prop({ type: String, required: true, enum: QuestionType })
  type: QuestionType;

  @Prop({ type: String, required: true, trim: true })
  statement: string;

  @Prop({
    type: Number,
    required: true,
    validate: {
      validator: (points: number) => points > 0,
      message: 'Le barème doit être positif',
    },
  })
  points: number;

  /** QCM uniquement. */
  @Prop({ type: String, enum: ChoiceMode })
  choiceMode?: ChoiceMode;

  /** QCM uniquement ; vide pour une question Explain. */
  @Prop({ type: [OptionSchema], default: [] })
  options: Option[];

  /** Explain uniquement ; réservé au formateur. */
  @Prop({ type: String, trim: true })
  gradingInstructions?: string;
}

export const QuestionSchema = SchemaFactory.createForClass(Question);
