import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Classroom } from './schemas/classroom.schema.js';
import { Membership } from './schemas/membership.schema.js';

/** Classes, membres et contrôle d'appartenance (propriétaire ou membre). */
@Injectable()
export class ClassesService {
  constructor(
    @InjectModel(Classroom.name)
    private readonly classroomModel: Model<Classroom>,
    @InjectModel(Membership.name)
    private readonly membershipModel: Model<Membership>,
  ) {}
}
