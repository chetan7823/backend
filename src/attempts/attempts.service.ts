import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class AttemptsService {
  constructor(private readonly prisma: PrismaService) {}

  /* ── Start ── */

  async start(testId: string, userId: string) {
    const test = await this.prisma.test.findUnique({
      where: { id: testId },
      include: { testQuestions: true },
    });

    if (!test) throw new NotFoundException('Test not found');

    const attempt = await this.prisma.attempt.create({
      data: {
        testId,
        userId,
        items: {
          create: test.testQuestions.map((tq) => ({
            questionId: tq.questionId,
          })),
        },
      },
      include: { items: true },
    });

    return attempt;
  }

  /* ── Submit ── */

  async submit(
    attemptId: string,
    userId: string,
    payload: { responses: Record<string, any>; times?: Record<string, number> },
  ) {
    const attempt = await this.prisma.attempt.findUnique({
      where: { id: attemptId },
      include: {
        test: {
          include: {
            testQuestions: { include: { question: true } },
          },
        },
        items: true,
      },
    });

    if (!attempt) throw new NotFoundException('Attempt not found');
    if (attempt.userId !== userId) throw new ForbiddenException();
    if (attempt.submittedAt)
      throw new BadRequestException('Attempt already submitted');

    const negativeMarking = (attempt.test.negativeMarking as any) ?? {
      mcq: 0,
    };
    const config = (attempt.test.config as any) ?? { numericTolerance: 0 };
    const tolerance: number = config.numericTolerance ?? 0;

    let totalScore = 0;
    const itemUpdates: Promise<any>[] = [];

    for (const tq of attempt.test.testQuestions) {
      const q = tq.question;
      const response = payload.responses[q.id];
      const timeSec = payload.times?.[q.id] ?? 0;

      let correct: boolean | null = null;
      let marks = 0;

      if (response !== undefined && response !== null) {
        switch (q.qType) {
          case 'MCQ': {
            const chosen = response?.option;
            const expected = (q.correctAnswer as any)?.option;
            correct = chosen === expected;
            marks = correct ? tq.marks : (negativeMarking.mcq ?? 0);
            break;
          }
          case 'NUMERIC': {
            const chosen = Number(response?.value);
            const expected = Number((q.correctAnswer as any)?.value);
            correct = Math.abs(chosen - expected) <= tolerance;
            marks = correct ? tq.marks : 0;
            break;
          }
          case 'PASSAGE': {
            correct =
              JSON.stringify(response) === JSON.stringify(q.correctAnswer);
            marks = correct ? tq.marks : 0;
            break;
          }
        }
      }

      totalScore += marks;

      const existingItem = attempt.items.find(
        (i) => i.questionId === q.id,
      );

      if (existingItem) {
        itemUpdates.push(
          this.prisma.attemptItem.update({
            where: { id: existingItem.id },
            data: {
              chosenAnswer: response ?? undefined,
              correct,
              timeSpentSec: timeSec,
            },
          }),
        );
      }
    }

    await Promise.all(itemUpdates);

    await this.prisma.attempt.update({
      where: { id: attemptId },
      data: {
        score: totalScore,
        rawResponses: payload.responses,
        submittedAt: new Date(),
      },
    });

    return this.report(attemptId, userId);
  }

  /* ── Report ── */

  async report(attemptId: string, userId: string) {
    const attempt = await this.prisma.attempt.findUnique({
      where: { id: attemptId },
      include: {
        test: {
          select: { id: true, name: true, timeLimitSec: true },
        },
        items: {
          include: {
            question: {
              select: {
                id: true,
                qType: true,
                difficulty: true,
                topicId: true,
              },
            },
          },
        },
      },
    });

    if (!attempt) throw new NotFoundException('Attempt not found');
    if (attempt.userId !== userId) throw new ForbiddenException();

    // Build items
    const items = attempt.items.map((i) => ({
      questionId: i.questionId,
      qType: i.question.qType,
      chosenAnswer: i.chosenAnswer,
      correct: i.correct,
      timeSpentSec: i.timeSpentSec,
      difficulty: i.question.difficulty,
      topicId: i.question.topicId,
    }));

    // Aggregate topic stats
    const topicMap = new Map<
      string,
      { correct: number; attempted: number; totalTime: number }
    >();

    for (const it of items) {
      if (!topicMap.has(it.topicId)) {
        topicMap.set(it.topicId, { correct: 0, attempted: 0, totalTime: 0 });
      }
      const stat = topicMap.get(it.topicId)!;
      if (it.correct !== null) {
        stat.attempted++;
        if (it.correct) stat.correct++;
      }
      stat.totalTime += it.timeSpentSec;
    }

    const topicStats = Array.from(topicMap.entries()).map(
      ([topicId, stat]) => ({
        topicId,
        accuracy: stat.attempted ? stat.correct / stat.attempted : 0,
        avgTimeSec: stat.attempted
          ? Math.round(stat.totalTime / stat.attempted)
          : 0,
        attempted: stat.attempted,
      }),
    );

    return {
      attempt: {
        id: attempt.id,
        score: attempt.score,
        startedAt: attempt.startedAt,
        submittedAt: attempt.submittedAt,
      },
      test: attempt.test,
      items,
      topicStats,
    };
  }
}
