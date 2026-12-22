import { Controller } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { QuizzesService } from './quizzes.service.js';

@ApiTags('Quiz')
@ApiBearerAuth()
@Controller()
export class QuizzesController {
  constructor(private readonly quizzesService: QuizzesService) {}
}
