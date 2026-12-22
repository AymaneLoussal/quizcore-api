import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ClassesService } from '../classes/classes.service.js';
import { Quiz } from './schemas/quiz.schema.js';

/** Questions d'un quiz en brouillon. */
@Injectable()
export class QuestionsService {
  constructor(
    @InjectModel(Quiz.name) private readonly quizModel: Model<Quiz>,
    private readonly classesService: ClassesService,
  ) {}
}
