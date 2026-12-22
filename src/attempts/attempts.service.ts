import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ClassesService } from '../classes/classes.service.js';
import { QuizzesService } from '../quizzes/quizzes.service.js';
import { GradingService } from '../grading/grading.service.js';
import { Attempt } from './schemas/attempt.schema.js';

/** Soumission unique et consultation des tentatives. */
@Injectable()
export class AttemptsService {
  constructor(
    @InjectModel(Attempt.name) private readonly attemptModel: Model<Attempt>,
    private readonly classesService: ClassesService,
    private readonly quizzesService: QuizzesService,
    private readonly gradingService: GradingService,
  ) {}
}
