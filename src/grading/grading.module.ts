import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Attempt, AttemptSchema } from '../attempts/schemas/attempt.schema.js';
import { ClassesModule } from '../classes/classes.module.js';
import { QuizzesModule } from '../quizzes/quizzes.module.js';
import { GradingController } from './grading.controller.js';
import { GradingService } from './grading.service.js';

// Ce module n'importe pas AttemptsModule : c'est AttemptsModule qui l'utilise,
// ce qui évite une dépendance circulaire.
@Module({
  imports: [
    MongooseModule.forFeature([{ name: Attempt.name, schema: AttemptSchema }]),
    ClassesModule,
    QuizzesModule,
  ],
  controllers: [GradingController],
  providers: [GradingService],
  exports: [GradingService],
})
export class GradingModule {}
