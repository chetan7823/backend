import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { QType, Prisma } from '@prisma/client';

@Injectable()
export class QuestionsService {
  constructor(private readonly prisma: PrismaService) {}

  /* ── Question Banks ── */

  createBank(name: string) {
    return this.prisma.questionBank.create({ data: { name } });
  }

  listBanks() {
    return this.prisma.questionBank.findMany({ orderBy: { name: 'asc' } });
  }

  /* ── Questions ── */

  createQuestion(dto: CreateQuestionDto) {
    return this.prisma.question.create({
      data: {
        bankId: dto.bankId,
        subjectId: dto.subjectId,
        topicId: dto.topicId,
        subtopicId: dto.subtopicId,
        qType: dto.qType as QType,
        stem: dto.stem,
        options: dto.options ?? Prisma.JsonNull,
        correctAnswer: dto.correctAnswer,
        explanation: dto.explanation,
        difficulty: dto.difficulty ?? 3,
        tags: dto.tags ?? [],
      },
    });
  }

  list(filters: {
    topicId?: string;
    difficulty?: number;
    qType?: string;
    search?: string;
  }) {
    const where: Prisma.QuestionWhereInput = { isActive: true };

    if (filters.topicId) where.topicId = filters.topicId;
    if (filters.difficulty) where.difficulty = filters.difficulty;
    if (filters.qType) where.qType = filters.qType as QType;
    if (filters.search) {
      where.stem = { contains: filters.search, mode: 'insensitive' };
    }

    return this.prisma.question.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  update(id: string, data: Partial<CreateQuestionDto> & { isActive?: boolean }) {
    const updateData: Prisma.QuestionUpdateInput = {};

    if (data.stem !== undefined) updateData.stem = data.stem;
    if (data.explanation !== undefined) updateData.explanation = data.explanation;
    if (data.difficulty !== undefined) updateData.difficulty = data.difficulty;
    if (data.tags !== undefined) updateData.tags = data.tags;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;
    if (data.options !== undefined) updateData.options = data.options;
    if (data.correctAnswer !== undefined) updateData.correctAnswer = data.correctAnswer;

    return this.prisma.question.update({ where: { id }, data: updateData });
  }
}
