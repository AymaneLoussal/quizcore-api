import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ClassesService } from '../classes/classes.service.js';
import { Quiz } from './schemas/quiz.schema.js';

/** Cycle de vie du quiz : brouillon, publication, clôture. */
@Injectable()
export class QuizzesService {
  constructor(
    @InjectModel(Quiz.name) private readonly quizModel: Model<Quiz>,
    private readonly classesService: ClassesService,
  ) {}
}
