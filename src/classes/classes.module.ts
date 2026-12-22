import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ClassesController } from './classes.controller.js';
import { ClassesService } from './classes.service.js';
import { Classroom, ClassroomSchema } from './schemas/classroom.schema.js';
import { Membership, MembershipSchema } from './schemas/membership.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Classroom.name, schema: ClassroomSchema },
      { name: Membership.name, schema: MembershipSchema },
    ]),
  ],
  controllers: [ClassesController],
  providers: [ClassesService],
  exports: [ClassesService],
})
export class ClassesModule {}
