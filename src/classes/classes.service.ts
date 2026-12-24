import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { isDuplicateKeyError } from '../common/filters/is-duplicate-key-error.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import type { UserDocument } from '../users/schemas/user.schema.js';
import { generateClassCode } from './class-code.js';
import type { CreateClassDto } from './dto/create-class.dto.js';
import type { MemberResponseDto } from './dto/member-response.dto.js';
import type { UpdateClassDto } from './dto/update-class.dto.js';
import {
  Classroom,
  type ClassroomDocument,
} from './schemas/classroom.schema.js';
import { Membership } from './schemas/membership.schema.js';

const MAX_CODE_ATTEMPTS = 5;

/** Classes, membres et contrôle d'appartenance (propriétaire ou membre). */
@Injectable()
export class ClassesService {
  constructor(
    @InjectModel(Classroom.name)
    private readonly classroomModel: Model<Classroom>,
    @InjectModel(Membership.name)
    private readonly membershipModel: Model<Membership>,
  ) {}

  /** Le code est tiré au hasard ; s'il est déjà pris, on en tire un autre. */
  async create(
    teacherId: string,
    dto: CreateClassDto,
  ): Promise<ClassroomDocument> {
    for (let attempt = 1; ; attempt++) {
      try {
        return await this.classroomModel.create({
          name: dto.name,
          description: dto.description,
          code: generateClassCode(),
          teacherId: new Types.ObjectId(teacherId),
        });
      } catch (error) {
        if (!isDuplicateKeyError(error) || attempt === MAX_CODE_ATTEMPTS)
          throw error;
      }
    }
  }

  /** Formateur : les classes qu'il a créées. Apprenant : celles qu'il a rejointes. */
  async findAllFor(user: AuthenticatedUser): Promise<ClassroomDocument[]> {
    const userId = new Types.ObjectId(user.id);
    const filter =
      user.role === UserRole.TEACHER
        ? { teacherId: userId }
        : {
            _id: {
              $in: await this.membershipModel.distinct('classId', {
                learnerId: userId,
              }),
            },
          };
    return this.classroomModel.find(filter).sort({ createdAt: -1 }).exec();
  }

  async update(
    classId: Types.ObjectId,
    teacherId: string,
    dto: UpdateClassDto,
  ): Promise<ClassroomDocument> {
    const classroom = await this.findOwned(classId, teacherId);
    if (dto.name !== undefined) classroom.name = dto.name;
    if (dto.description !== undefined) classroom.description = dto.description;
    return classroom.save();
  }

  async findMembers(
    classId: Types.ObjectId,
    teacherId: string,
  ): Promise<MemberResponseDto[]> {
    await this.findOwned(classId, teacherId);
    const memberships = await this.membershipModel
      .find({ classId })
      .sort({ joinedAt: 1 })
      .populate<{ learnerId: UserDocument }>('learnerId')
      .exec();
    return memberships.map(({ learnerId: learner, joinedAt }) => ({
      id: learner.id,
      name: learner.name,
      email: learner.email,
      joinedAt,
    }));
  }

  /** Renvoie la classe si le formateur en est propriétaire ; sinon 404 ou 403. */
  async findOwned(
    classId: Types.ObjectId,
    teacherId: string,
  ): Promise<ClassroomDocument> {
    const classroom = await this.findExisting(classId);
    if (!classroom.teacherId.equals(teacherId)) {
      throw new ForbiddenException('Cette classe ne vous appartient pas');
    }
    return classroom;
  }

  /** Renvoie la classe si l'utilisateur en est propriétaire ou membre ; sinon 404 ou 403. */
  async findAccessible(
    classId: Types.ObjectId,
    user: AuthenticatedUser,
  ): Promise<ClassroomDocument> {
    if (user.role === UserRole.TEACHER) return this.findOwned(classId, user.id);

    const classroom = await this.findExisting(classId);
    const isMember = await this.isMember(classId, new Types.ObjectId(user.id));
    if (!isMember)
      throw new ForbiddenException('Vous n’êtes pas membre de cette classe');
    return classroom;
  }

  async isMember(
    classId: Types.ObjectId,
    learnerId: Types.ObjectId,
  ): Promise<boolean> {
    return (await this.membershipModel.exists({ classId, learnerId })) !== null;
  }

  /** Inscrit l'apprenant. Un second appel ne crée pas de doublon. */
  async addMember(
    classId: Types.ObjectId,
    learnerId: Types.ObjectId,
  ): Promise<void> {
    await this.membershipModel
      .updateOne({ classId, learnerId }, {}, { upsert: true })
      .exec();
  }

  private async findExisting(
    classId: Types.ObjectId,
  ): Promise<ClassroomDocument> {
    const classroom = await this.classroomModel.findById(classId).exec();
    if (!classroom) throw new NotFoundException('Classe introuvable');
    return classroom;
  }
}
