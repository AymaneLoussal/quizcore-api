import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ClassesService } from '../classes/classes.service.js';
import { isDuplicateKeyError } from '../common/filters/is-duplicate-key-error.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { GradingService } from '../grading/grading.service.js';
import { QuizStatus } from '../quizzes/enums/quiz-status.enum.js';
import { sumPoints } from '../quizzes/points.js';
import { QuizzesService } from '../quizzes/quizzes.service.js';
import type { QuizDocument } from '../quizzes/schemas/quiz.schema.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import type { UserDocument } from '../users/schemas/user.schema.js';
import { findAnswerErrors, type SubmittedAnswer } from './answer-rules.js';
import {
  LearnerAttemptDto,
  TeacherAttemptDto,
} from './dto/attempt-detail.dto.js';
import {
  type MyAttemptDto,
  type ReceivedAttemptDto,
  toAttemptSummary,
} from './dto/attempt-summary.dto.js';
import type { SubmitAttemptDto } from './dto/submit-attempt.dto.js';
import { AttemptStatus } from './enums/attempt-status.enum.js';
import { Attempt, type AttemptDocument } from './schemas/attempt.schema.js';

/** Soumission unique et consultation des tentatives. */
@Injectable()
export class AttemptsService {
  constructor(
    @InjectModel(Attempt.name) private readonly attemptModel: Model<Attempt>,
    private readonly classesService: ClassesService,
    private readonly quizzesService: QuizzesService,
    private readonly gradingService: GradingService,
  ) {}

  async submit(
    quizId: Types.ObjectId,
    user: AuthenticatedUser,
    dto: SubmitAttemptDto,
  ): Promise<LearnerAttemptDto> {
    const quiz = await this.quizzesService.findExisting(quizId);
    await this.classesService.findAccessible(quiz.classId, user);
    if (quiz.status !== QuizStatus.PUBLISHED) {
      throw new ConflictException('Ce quiz n’accepte pas de soumission');
    }

    const submitted = dto.answers.map(normalizeAnswer);
    const errors = findAnswerErrors(quiz.questions, submitted);
    if (errors.length > 0) throw new BadRequestException(errors);

    const attempt = this.buildAttempt(quiz, user.id, submitted);
    this.gradingService.gradeAutomatically(attempt, quiz);
    await this.insert(attempt);
    return LearnerAttemptDto.from(attempt, quiz);
  }

  /** Tentatives reçues pour un quiz, vues par son propriétaire. */
  async findReceived(
    quizId: Types.ObjectId,
    teacherId: string,
  ): Promise<ReceivedAttemptDto[]> {
    await this.quizzesService.findOwned(quizId, teacherId);
    const attempts = await this.attemptModel
      .find({ quizId })
      .sort({ submittedAt: 1 })
      .populate<{ learnerId: UserDocument }>('learnerId')
      .exec();
    return attempts.map((attempt) => {
      const { id, name, email } = attempt.learnerId;
      return {
        ...toAttemptSummary(attempt, quizId.toString()),
        learner: { id, name, email },
      };
    });
  }

  async findMine(learnerId: string): Promise<MyAttemptDto[]> {
    const attempts = await this.attemptModel
      .find({ learnerId: new Types.ObjectId(learnerId) })
      .sort({ submittedAt: -1 })
      .populate<{ quizId: QuizDocument }>('quizId')
      .exec();
    return attempts.map((attempt) => ({
      ...toAttemptSummary(attempt, attempt.quizId.id),
      quizTitle: attempt.quizId.title,
    }));
  }

  /** L'auteur voit sa tentative ; le formateur, celles de ses quiz. */
  async findOne(
    attemptId: Types.ObjectId,
    user: AuthenticatedUser,
  ): Promise<LearnerAttemptDto | TeacherAttemptDto> {
    const attempt = await this.attemptModel.findById(attemptId).exec();
    if (!attempt) throw new NotFoundException('Tentative introuvable');

    if (user.role === UserRole.TEACHER) {
      return TeacherAttemptDto.from(
        attempt,
        await this.quizzesService.findOwned(attempt.quizId, user.id),
      );
    }
    if (!attempt.learnerId.equals(user.id)) {
      throw new ForbiddenException('Cette tentative n’est pas la vôtre');
    }
    return LearnerAttemptDto.from(
      attempt,
      await this.quizzesService.findExisting(attempt.quizId),
    );
  }

  /** Les réponses sont rangées dans l'ordre des questions du quiz. */
  private buildAttempt(
    quiz: QuizDocument,
    learnerId: string,
    submitted: SubmittedAnswer[],
  ): AttemptDocument {
    const byQuestion = new Map(
      submitted.map((answer) => [answer.questionId, answer]),
    );
    return new this.attemptModel({
      quizId: quiz._id,
      learnerId: new Types.ObjectId(learnerId),
      status: AttemptStatus.PENDING_REVIEW,
      maxPoints: sumPoints(quiz.questions.map(({ points }) => points)),
      answers: quiz.questions.map(({ _id }) => {
        const answer = byQuestion.get(_id.toString());
        return {
          questionId: _id,
          selectedOptionIds: answer?.selectedOptionIds.map(
            (id) => new Types.ObjectId(id),
          ),
          text: answer?.text,
        };
      }),
    });
  }

  /** L'index unique quizId + learnerId bloque une seconde soumission, même simultanée. */
  private async insert(attempt: AttemptDocument): Promise<void> {
    try {
      await attempt.save();
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictException('Vous avez déjà soumis ce quiz');
      }
      throw error;
    }
  }
}

/** Met les identifiants en minuscules, comme ceux de MongoDB, pour pouvoir les comparer. */
function normalizeAnswer(
  answer: SubmitAttemptDto['answers'][number],
): SubmittedAnswer {
  return {
    questionId: answer.questionId.toLowerCase(),
    selectedOptionIds: (answer.selectedOptionIds ?? []).map((id) =>
      id.toLowerCase(),
    ),
    text: answer.text || undefined,
  };
}
