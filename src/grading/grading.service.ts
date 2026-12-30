import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { TeacherAttemptDto } from '../attempts/dto/attempt-detail.dto.js';
import { AttemptStatus } from '../attempts/enums/attempt-status.enum.js';
import {
  Attempt,
  type AttemptDocument,
} from '../attempts/schemas/attempt.schema.js';
import { saveOrConflict } from '../common/persistence/save-or-conflict.js';
import { QuestionType } from '../quizzes/enums/question-type.enum.js';
import { QuizzesService } from '../quizzes/quizzes.service.js';
import type { QuizDocument } from '../quizzes/schemas/quiz.schema.js';
import type { GradeAnswerDto } from './dto/grade-answer.dto.js';
import { finalizeIfComplete, scoreQcm } from './scoring.js';

/** Correction des QCM, notation des réponses Explain et calcul final. */
@Injectable()
export class GradingService {
  constructor(
    @InjectModel(Attempt.name) private readonly attemptModel: Model<Attempt>,
    private readonly quizzesService: QuizzesService,
  ) {}

  /** Note les QCM d'une tentative pas encore enregistrée ; les Explain restent sans note. */
  gradeAutomatically(attempt: AttemptDocument, quiz: QuizDocument): void {
    for (const answer of attempt.answers) {
      const question = quiz.questions.find(({ _id }) =>
        _id.equals(answer.questionId),
      );
      if (question?.type === QuestionType.QCM) {
        answer.awardedPoints = scoreQcm(question, answer.selectedOptionIds);
      }
    }
    finalizeIfComplete(attempt);
  }

  /** Note une réponse Explain. La dernière note déclenche le calcul final. */
  async gradeAnswer(
    attemptId: Types.ObjectId,
    questionId: Types.ObjectId,
    teacherId: string,
    dto: GradeAnswerDto,
  ): Promise<TeacherAttemptDto> {
    const attempt = await this.attemptModel.findById(attemptId).exec();
    if (!attempt) throw new NotFoundException('Tentative introuvable');
    const quiz = await this.quizzesService.findOwned(attempt.quizId, teacherId);

    const question = quiz.questions.find(({ _id }) => _id.equals(questionId));
    const answer = attempt.answers.find((item) =>
      item.questionId.equals(questionId),
    );
    if (!question || !answer)
      throw new NotFoundException('Question introuvable');

    if (question.type !== QuestionType.EXPLAIN) {
      throw new BadRequestException('Un QCM est corrigé automatiquement');
    }
    if (dto.points > question.points) {
      throw new BadRequestException(
        `La note doit être comprise entre 0 et ${question.points}`,
      );
    }
    if (attempt.status === AttemptStatus.GRADED) {
      throw new ConflictException(
        'La note finale de cette tentative est déjà calculée',
      );
    }

    answer.awardedPoints = dto.points;
    if (dto.comment !== undefined) answer.comment = dto.comment ?? undefined;
    finalizeIfComplete(attempt);
    await saveOrConflict(
      attempt,
      'La tentative vient d’être modifiée ; réessayez',
    );
    return TeacherAttemptDto.from(attempt, quiz);
  }
}
