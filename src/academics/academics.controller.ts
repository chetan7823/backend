import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AcademicsService } from './academics.service';
import { JwtAuthGuard } from '../common/guards/jwt.guard';

@UseGuards(JwtAuthGuard)
@Controller()
export class AcademicsController {
  constructor(private readonly academics: AcademicsService) {}

  @Get('subjects')
  listSubjects() {
    return this.academics.listSubjects();
  }

  @Get('topics')
  listTopics(@Query('subjectId') subjectId: string) {
    return this.academics.listTopics(subjectId);      
  }

  @Get('subtopics')
  listSubtopics(@Query('topicId') topicId: string) {
    return this.academics.listSubtopics(topicId);
  }
}
