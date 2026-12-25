import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model, Types } from 'mongoose';
import { ClassesService } from '../classes/classes.service.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import type { CreateQuizDto } from './dto/create-quiz.dto.js';
import type { UpdateQuizDto } from './dto/update-quiz.dto.js';
import { QuizStatus } from './enums/quiz-status.enum.js';
import { findQuestionErrors } from './question-rules.js';
import { Quiz, type QuizDocument } from './schemas/quiz.schema.js';

/** Cycle de vie du quiz : brouillon, publication, clôture. */
@Injectable()
export class QuizzesService {
  constructor(
    @InjectModel(Quiz.name) private readonly quizModel: Model<Quiz>,
    private readonly classesService: ClassesService,
  ) {}

  async create(
    classId: Types.ObjectId,
    teacherId: string,
    dto: CreateQuizDto,
  ): Promise<QuizDocument> {
    await this.classesService.findOwned(classId, teacherId);
    return this.quizModel.create({
      classId,
      title: dto.title,
      description: dto.description,
    });
  }

  /** Formateur : tous les quiz de sa classe. Apprenant : seulement les quiz publiés. */
  async findAllFor(
    classId: Types.ObjectId,
    user: AuthenticatedUser,
  ): Promise<QuizDocument[]> {
    await this.classesService.findAccessible(classId, user);
    const filter =
      user.role === UserRole.TEACHER
        ? { classId }
        : { classId, status: QuizStatus.PUBLISHED };
    return this.quizModel.find(filter).sort({ createdAt: -1 }).exec();
  }

  /** Propriétaire : tout quiz de ses classes. Membre : un brouillon ou un quiz clôturé donne 404. */
  async findAccessible(
    quizId: Types.ObjectId,
    user: AuthenticatedUser,
  ): Promise<QuizDocument> {
    const quiz = await this.findExisting(quizId);
    await this.classesService.findAccessible(quiz.classId, user);
    if (
      user.role !== UserRole.TEACHER &&
      quiz.status !== QuizStatus.PUBLISHED
    ) {
      throw new NotFoundException('Quiz introuvable');
    }
    return quiz;
  }

  async findOwned(
    quizId: Types.ObjectId,
    teacherId: string,
  ): Promise<QuizDocument> {
    const quiz = await this.findExisting(quizId);
    await this.classesService.findOwned(quiz.classId, teacherId);
    return quiz;
  }

  /** Renvoie le quiz s'il est encore modifiable ; sinon 409. */
  async findDraft(
    quizId: Types.ObjectId,
    teacherId: string,
  ): Promise<QuizDocument> {
    const quiz = await this.findOwned(quizId, teacherId);
    if (quiz.status !== QuizStatus.DRAFT) {
      throw new ConflictException(
        'Un quiz publié ou clôturé ne peut plus être modifié',
      );
    }
    return quiz;
  }

  async update(
    quizId: Types.ObjectId,
    teacherId: string,
    dto: UpdateQuizDto,
  ): Promise<QuizDocument> {
    const quiz = await this.findDraft(quizId, teacherId);
    if (dto.title !== undefined) quiz.title = dto.title;
    if (dto.description !== undefined) quiz.description = dto.description;
    return this.save(quiz);
  }

  async remove(quizId: Types.ObjectId, teacherId: string): Promise<void> {
    await this.findDraft(quizId, teacherId);
    // Le statut est revérifié dans la suppression, au cas où le quiz vient d'être publié.
    const { deletedCount } = await this.quizModel
      .deleteOne({ _id: quizId, status: QuizStatus.DRAFT })
      .exec();
    if (deletedCount === 0)
      throw new ConflictException('Le quiz vient de changer');
  }

  async publish(
    quizId: Types.ObjectId,
    teacherId: string,
  ): Promise<QuizDocument> {
    const quiz = await this.findDraft(quizId, teacherId);
    if (quiz.questions.length === 0) {
      throw new ConflictException(
        'Un quiz doit contenir au moins une question pour être publié',
      );
    }
    if (
      quiz.questions.some((question) => findQuestionErrors(question).length > 0)
    ) {
      throw new ConflictException('Le quiz contient une question invalide');
    }
    quiz.status = QuizStatus.PUBLISHED;
    quiz.publishedAt = new Date();
    return this.save(quiz);
  }

  async close(
    quizId: Types.ObjectId,
    teacherId: string,
  ): Promise<QuizDocument> {
    const quiz = await this.findOwned(quizId, teacherId);
    if (quiz.status !== QuizStatus.PUBLISHED) {
      throw new ConflictException('Seul un quiz publié peut être clôturé');
    }
    quiz.status = QuizStatus.CLOSED;
    quiz.closedAt = new Date();
    return this.save(quiz);
  }

  /**
   * Le schéma active optimisticConcurrency : si une autre requête a enregistré le quiz
   * depuis sa lecture, Mongoose refuse d'écraser ses changements et on répond 409.
   * Une question ne peut donc pas être modifiée pendant que le quiz est publié.
   */
  async save(quiz: QuizDocument): Promise<QuizDocument> {
    try {
      return await quiz.save();
    } catch (error) {
      if (error instanceof mongoose.Error.VersionError) {
        throw new ConflictException(
          'Le quiz vient d’être modifié ; rechargez-le',
        );
      }
      throw error;
    }
  }

  private async findExisting(quizId: Types.ObjectId): Promise<QuizDocument> {
    const quiz = await this.quizModel.findById(quizId).exec();
    if (!quiz) throw new NotFoundException('Quiz introuvable');
    return quiz;
  }
}
