import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ClassesService } from '../classes/classes.service.js';
import { QuizzesService } from '../quizzes/quizzes.service.js';
import { Attempt } from '../attempts/schemas/attempt.schema.js';

/** Correction des QCM, notation des réponses Explain et calcul final. */
@Injectable()
export class GradingService {
  constructor(
    @InjectModel(Attempt.name) private readonly attemptModel: Model<Attempt>,
    private readonly classesService: ClassesService,
    private readonly quizzesService: QuizzesService,
  ) {}
}
