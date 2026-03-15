import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class AcademicsService {
  constructor(private readonly prisma: PrismaService) {}

  listSubjects() {
    return this.prisma.subject.findMany({ orderBy: { name: 'asc' } });
  }

  listTopics(subjectId: string) {
    return this.prisma.topic.findMany({
      where: { subjectId },
      orderBy: { name: 'asc' },
    });
  }

  listSubtopics(topicId: string) {
    return this.prisma.subtopic.findMany({
      where: { topicId },
      orderBy: { name: 'asc' },
    });
  }
}
