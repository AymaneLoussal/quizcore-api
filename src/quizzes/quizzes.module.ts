import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ClassesModule } from '../classes/classes.module.js';
import { QuestionsController } from './questions.controller.js';
import { QuestionsService } from './questions.service.js';
import { QuizzesController } from './quizzes.controller.js';
import { QuizzesService } from './quizzes.service.js';
import { Quiz, QuizSchema } from './schemas/quiz.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Quiz.name, schema: QuizSchema }]),
    ClassesModule,
  ],
  controllers: [QuizzesController, QuestionsController],
  providers: [QuizzesService, QuestionsService],
  exports: [QuizzesService],
})
export class QuizzesModule {}
