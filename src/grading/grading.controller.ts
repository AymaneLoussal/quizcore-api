import { Controller } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { GradingService } from './grading.service.js';

@ApiTags('Correction')
@ApiBearerAuth()
@Controller('attempts/:attemptId/answers/:questionId/grade')
export class GradingController {
  constructor(private readonly gradingService: GradingService) {}
}
