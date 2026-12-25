import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Types } from 'mongoose';
import type { CreateQuestionDto } from './dto/create-question.dto.js';
import type { UpdateQuestionDto } from './dto/update-question.dto.js';
import { findQuestionErrors } from './question-rules.js';
import { QuizzesService } from './quizzes.service.js';
import type { Option, Question } from './schemas/question.schema.js';
import type { QuizDocument } from './schemas/quiz.schema.js';

/** Questions d'un quiz en brouillon. */
@Injectable()
export class QuestionsService {
  constructor(private readonly quizzesService: QuizzesService) {}

  async add(
    quizId: Types.ObjectId,
    teacherId: string,
    dto: CreateQuestionDto,
  ): Promise<Question> {
    const quiz = await this.quizzesService.findDraft(quizId, teacherId);
    // Mongoose génère l'_id de la question et de ses propositions.
    quiz.questions.push({
      type: dto.type,
      statement: dto.statement,
      points: dto.points,
      choiceMode: dto.choiceMode ?? undefined,
      options: dto.options ?? [],
      gradingInstructions: dto.gradingInstructions ?? undefined,
    } as Question);

    const question = quiz.questions[quiz.questions.length - 1];
    this.assertValid(question);
    await this.quizzesService.save(quiz);
    return question;
  }

  async update(
    quizId: Types.ObjectId,
    questionId: Types.ObjectId,
    teacherId: string,
    dto: UpdateQuestionDto,
  ): Promise<Question> {
    const quiz = await this.quizzesService.findDraft(quizId, teacherId);
    const question = this.findQuestion(quiz, questionId);

    if (dto.statement !== undefined) question.statement = dto.statement;
    if (dto.points !== undefined) question.points = dto.points;
    if (dto.choiceMode !== undefined)
      question.choiceMode = dto.choiceMode ?? undefined;
    if (dto.options !== undefined)
      question.options = (dto.options ?? []) as Option[];
    if (dto.gradingInstructions !== undefined) {
      question.gradingInstructions = dto.gradingInstructions ?? undefined;
    }

    // Les règles portent sur la question complète, pas seulement sur les champs reçus.
    this.assertValid(question);
    await this.quizzesService.save(quiz);
    return question;
  }

  async remove(
    quizId: Types.ObjectId,
    questionId: Types.ObjectId,
    teacherId: string,
  ): Promise<void> {
    const quiz = await this.quizzesService.findDraft(quizId, teacherId);
    this.findQuestion(quiz, questionId);
    quiz.questions = quiz.questions.filter(
      (question) => !question._id.equals(questionId),
    );
    await this.quizzesService.save(quiz);
  }

  private findQuestion(
    quiz: QuizDocument,
    questionId: Types.ObjectId,
  ): Question {
    const question = quiz.questions.find(({ _id }) => _id.equals(questionId));
    if (!question) throw new NotFoundException('Question introuvable');
    return question;
  }

  private assertValid(question: Question): void {
    const errors = findQuestionErrors(question);
    if (errors.length > 0) throw new BadRequestException(errors);
  }
}
