import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateTestDto } from './dto/create-test.dto';
import { TestMode, TestVisibility } from '@prisma/client';

@Injectable()
export class TestsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateTestDto) {
    return this.prisma.test.create({
      data: {
        name: dto.name,
        mode: dto.mode as TestMode,
        timeLimitSec: dto.timeLimitSec,
        negativeMarking: dto.negativeMarking ?? { mcq: 0 },
        config: dto.config ?? { numericTolerance: 0 },
        visibility: (dto.visibility as TestVisibility) ?? TestVisibility.PUBLIC,
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : null,
      },
    });
  }

  addQuestion(testId: string, questionId: string, marks: number = 1) {
    return this.prisma.testQuestion.create({
      data: { testId, questionId, marks },
    });
  }

  list() {
    return this.prisma.test.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        mode: true,
        timeLimitSec: true,
        visibility: true,
        scheduledAt: true,
        createdAt: true,
      },
    });
  }

  async get(testId: string) {
    const test = await this.prisma.test.findUnique({
      where: { id: testId },
      include: {
        testQuestions: {
          include: { question: true },
        },
      },
    });

    if (!test) throw new NotFoundException('Test not found');
    return test;
  }
}
