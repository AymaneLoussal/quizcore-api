import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { UserRole } from './enums/user-role.enum.js';
import { User, type UserDocument } from './schemas/user.schema.js';

export type NewUser = Pick<User, 'name' | 'email' | 'passwordHash' | 'role'>;

/** Création et recherche des comptes. */
@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
  ) {}

  /** Si l'e-mail existe déjà, l'index unique bloque et DuplicateKeyFilter répond 409. */
  create(user: NewUser): Promise<UserDocument> {
    return this.userModel.create(user);
  }

  findById(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).exec();
  }

  /** L'e-mail doit déjà être normalisé (voir NormalizeEmail). */
  findLearnerByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email, role: UserRole.LEARNER }).exec();
  }

  /** Seule lecture qui inclut le hash : elle sert à la connexion. */
  findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email }).select('+passwordHash').exec();
  }
}
