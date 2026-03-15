import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { Prisma, QType, TestMode, TestVisibility } from '@prisma/client';
import { parseFileToRows } from './utils/csv-xlsx';
import {
  normalizeName,
  toInt,
  toFloat,
  safeParseJson,
  splitTags,
  qTypeFrom,
  testModeFrom,
  visibilityFrom,
  stemHash,
} from './utils/normalize';
import { TEMPLATES } from './templates/csv-templates';

/* ── Shared types ── */

export interface RowError {
  row: number;
  message: string;
}

export interface ImportResult {
  success: boolean;
  summary: {
    rows: number;
    created: Record<string, number>;
    updated: Record<string, number>;
    skipped: number;
  };
  errors: RowError[];
}

/* ── Chunk helper ── */

function chunk<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

@Injectable()
export class AdminImportService {
  constructor(private readonly prisma: PrismaService) {}

  /* ================================================================
     parseFile – detect CSV/XLSX and return row objects
     ================================================================ */

  parseFile(
    file: Express.Multer.File,
    opts: { delimiter?: string; encoding?: string },
  ): Record<string, string>[] {
    if (!file || !file.buffer || file.buffer.length === 0) {
      throw new BadRequestException('Uploaded file is empty');
    }
    return parseFileToRows(file.buffer, file.originalname, {
      delimiter: opts.delimiter,
      encoding: (opts.encoding as BufferEncoding) || undefined,
    });
  }

  /* ================================================================
     Templates
     ================================================================ */

  getTemplate(type: string): { filename: string; content: string } {
    const tpl = TEMPLATES[type];
    if (!tpl) {
      throw new NotFoundException(
        `Unknown template "${type}". Available: ${Object.keys(TEMPLATES).join(', ')}`,
      );
    }
    return tpl;
  }

  /* ================================================================
     SUBJECTS / TOPICS / SUBTOPICS
     ================================================================ */

  async importSubjectsTopics(
    rows: Record<string, string>[],
    opts: { dryRun: boolean },
  ): Promise<ImportResult> {
    const errors: RowError[] = [];
    const created = { subjects: 0, topics: 0, subtopics: 0 };
    const updated = { subjects: 0, topics: 0, subtopics: 0 };
    let skipped = 0;

    // Local caches for dedup within batch
    const subjectCache = new Map<string, string>(); // name → id
    const topicCache = new Map<string, string>();    // subjectId|name → id
    const subtopicCache = new Map<string, string>(); // topicId|name → id

    // Pre-warm caches
    for (const s of await this.prisma.subject.findMany()) {
      subjectCache.set(s.name.toLowerCase(), s.id);
    }
    for (const t of await this.prisma.topic.findMany()) {
      topicCache.set(`${t.subjectId}|${t.name.toLowerCase()}`, t.id);
    }
    for (const st of await this.prisma.subtopic.findMany()) {
      subtopicCache.set(`${st.topicId}|${st.name.toLowerCase()}`, st.id);
    }

    const chunks = chunk(rows, 500);

    for (const batch of chunks) {
      const ops = async (
        tx: Prisma.TransactionClient | PrismaService,
      ) => {
        for (const row of batch) {
          const rowIdx =
            rows.indexOf(row) + 2; // +2: 1-based + header row

          const subjectName = normalizeName(row.subject_name);
          if (!subjectName) {
            errors.push({ row: rowIdx, message: 'subject_name is required' });
            skipped++;
            continue;
          }

          // ── Subject ──
          const subKey = subjectName.toLowerCase();
          let subjectId = subjectCache.get(subKey);
          if (!subjectId) {
            if (!opts.dryRun) {
              const s = await tx.subject.upsert({
                where: { name: subjectName },
                update: {},
                create: { name: subjectName },
              });
              subjectId = s.id;
            } else {
              subjectId = `dry-${subKey}`;
            }
            subjectCache.set(subKey, subjectId);
            created.subjects++;
          } else {
            updated.subjects++;
          }

          // ── Topic ──
          const topicName = normalizeName(row.topic_name);
          if (!topicName) continue; // subject-only row

          const weightHint = toInt(row.weight_hint);
          const topKey = `${subjectId}|${topicName.toLowerCase()}`;
          let topicId = topicCache.get(topKey);
          if (!topicId) {
            if (!opts.dryRun) {
              // No composite unique in Prisma, so find or create
              let existing = await tx.topic.findFirst({
                where: { subjectId, name: topicName },
              });
              if (existing) {
                if (weightHint !== null && existing.weightHint !== weightHint) {
                  existing = await tx.topic.update({
                    where: { id: existing.id },
                    data: { weightHint },
                  });
                  updated.topics++;
                } else {
                  updated.topics++;
                }
                topicId = existing.id;
              } else {
                const t = await tx.topic.create({
                  data: { subjectId, name: topicName, weightHint },
                });
                topicId = t.id;
                created.topics++;
              }
            } else {
              topicId = `dry-${topKey}`;
              created.topics++;
            }
            topicCache.set(topKey, topicId);
          } else {
            updated.topics++;
          }

          // ── Subtopic ──
          const subtopicName = normalizeName(row.subtopic_name);
          if (!subtopicName) continue;

          const stKey = `${topicId}|${subtopicName.toLowerCase()}`;
          if (!subtopicCache.has(stKey)) {
            if (!opts.dryRun) {
              let existing = await tx.subtopic.findFirst({
                where: { topicId, name: subtopicName },
              });
              if (!existing) {
                existing = await tx.subtopic.create({
                  data: { topicId, name: subtopicName },
                });
                created.subtopics++;
              } else {
                updated.subtopics++;
              }
              subtopicCache.set(stKey, existing.id);
            } else {
              subtopicCache.set(stKey, `dry-${stKey}`);
              created.subtopics++;
            }
          } else {
            updated.subtopics++;
          }
        }
      };

      if (opts.dryRun) {
        await ops(this.prisma);
      } else {
        await this.prisma.$transaction(async (tx) => ops(tx));
      }
    }

    return {
      success: errors.length === 0,
      summary: { rows: rows.length, created, updated, skipped },
      errors,
    };
  }

  /* ================================================================
     QUESTION BANKS
     ================================================================ */

  async importQuestionBanks(
    rows: Record<string, string>[],
    opts: { dryRun: boolean },
  ): Promise<ImportResult> {
    const errors: RowError[] = [];
    const created = { banks: 0 };
    const updated = { banks: 0 };
    let skipped = 0;

    const bankNames = new Set<string>();
    for (const b of await this.prisma.questionBank.findMany()) {
      bankNames.add(b.name.toLowerCase());
    }

    const chunks_ = chunk(rows, 500);
    for (const batch of chunks_) {
      const ops = async (tx: Prisma.TransactionClient | PrismaService) => {
        for (const row of batch) {
          const rowIdx = rows.indexOf(row) + 2;
          const name = normalizeName(row.name);
          if (!name) {
            errors.push({ row: rowIdx, message: 'name is required' });
            skipped++;
            continue;
          }
          if (bankNames.has(name.toLowerCase())) {
            updated.banks++;
            continue;
          }
          if (!opts.dryRun) {
            await tx.questionBank.create({ data: { name } });
          }
          bankNames.add(name.toLowerCase());
          created.banks++;
        }
      };

      if (opts.dryRun) {
        await ops(this.prisma);
      } else {
        await this.prisma.$transaction(async (tx) => ops(tx));
      }
    }

    return {
      success: errors.length === 0,
      summary: { rows: rows.length, created, updated, skipped },
      errors,
    };
  }

  /* ================================================================
     QUESTIONS
     ================================================================ */

  async importQuestions(
    rows: Record<string, string>[],
    opts: { dryRun: boolean },
  ): Promise<ImportResult> {
    const errors: RowError[] = [];
    const created = { questions: 0 };
    const updated = { questions: 0 };
    let skipped = 0;

    // Pre-warm lookup maps
    const bankByName = new Map<string, string>();
    for (const b of await this.prisma.questionBank.findMany()) {
      bankByName.set(b.name.toLowerCase(), b.id);
    }
    const subjectByName = new Map<string, string>();
    for (const s of await this.prisma.subject.findMany()) {
      subjectByName.set(s.name.toLowerCase(), s.id);
    }
    const topicsBySubject = new Map<string, Map<string, string>>(); // subjectId -> (name -> topicId)
    for (const t of await this.prisma.topic.findMany()) {
      if (!topicsBySubject.has(t.subjectId))
        topicsBySubject.set(t.subjectId, new Map());
      topicsBySubject.get(t.subjectId)!.set(t.name.toLowerCase(), t.id);
    }
    const subtopicsByTopic = new Map<string, Map<string, string>>();
    for (const st of await this.prisma.subtopic.findMany()) {
      if (!subtopicsByTopic.has(st.topicId))
        subtopicsByTopic.set(st.topicId, new Map());
      subtopicsByTopic.get(st.topicId)!.set(st.name.toLowerCase(), st.id);
    }

    const chunks_ = chunk(rows, 200);

    for (const batch of chunks_) {
      const ops = async (tx: Prisma.TransactionClient | PrismaService) => {
        for (const row of batch) {
          const rowIdx = rows.indexOf(row) + 2;
          const rowErrors: string[] = [];

          // ── Resolve bank ──
          let bankId = normalizeName(row.bank_id) || null;
          if (!bankId) {
            const bName = normalizeName(row.bank_name);
            if (!bName) {
              rowErrors.push('bank_id or bank_name is required');
            } else {
              bankId = bankByName.get(bName.toLowerCase()) ?? null;
              if (!bankId) {
                // Auto-create bank
                if (!opts.dryRun) {
                  const newBank = await tx.questionBank.create({
                    data: { name: bName },
                  });
                  bankId = newBank.id;
                  bankByName.set(bName.toLowerCase(), bankId);
                } else {
                  bankId = `dry-bank-${bName}`;
                  bankByName.set(bName.toLowerCase(), bankId);
                }
              }
            }
          }

          // ── Resolve subject ──
          let subjectId = normalizeName(row.subject_id) || null;
          if (!subjectId) {
            const sName = normalizeName(row.subject_name);
            if (!sName) {
              rowErrors.push('subject_id or subject_name is required');
            } else {
              subjectId = subjectByName.get(sName.toLowerCase()) ?? null;
              if (!subjectId) rowErrors.push(`Subject "${sName}" not found`);
            }
          }

          // ── Resolve topic ──
          let topicId = normalizeName(row.topic_id) || null;
          if (!topicId && subjectId) {
            const tName = normalizeName(row.topic_name);
            if (!tName) {
              rowErrors.push('topic_id or topic_name is required');
            } else {
              topicId =
                topicsBySubject.get(subjectId)?.get(tName.toLowerCase()) ??
                null;
              if (!topicId) rowErrors.push(`Topic "${tName}" not found for subject`);
            }
          }

          // ── Resolve subtopic (optional) ──
          let subtopicId = normalizeName(row.subtopic_id) || null;
          if (!subtopicId && topicId) {
            const stName = normalizeName(row.subtopic_name);
            if (stName) {
              subtopicId =
                subtopicsByTopic.get(topicId)?.get(stName.toLowerCase()) ??
                null;
              if (!subtopicId)
                rowErrors.push(`Subtopic "${stName}" not found for topic`);
            }
          }

          // ── qType ──
          const qt = qTypeFrom(row.qtype);
          if (!qt) rowErrors.push(`qtype is required and must be MCQ, NUMERIC or PASSAGE`);

          // ── stem ──
          const stem = normalizeName(row.stem);
          if (!stem) rowErrors.push('stem is required');

          // ── options / correctAnswer ──
          const optParsed = safeParseJson(row.options_json, 'options_json');
          if (optParsed.error) rowErrors.push(optParsed.error);

          const caParsed = safeParseJson(
            row.correct_answer_json,
            'correct_answer_json',
          );
          if (caParsed.error) rowErrors.push(caParsed.error);
          if (!caParsed.value && !caParsed.error)
            rowErrors.push('correct_answer_json is required');

          // MCQ validation
          if (qt === 'MCQ' && optParsed.value && caParsed.value) {
            const keys = Object.keys(optParsed.value);
            if (keys.length < 2)
              rowErrors.push('MCQ options_json should have at least 2 options');
            if (
              caParsed.value.option &&
              !keys.includes(caParsed.value.option)
            ) {
              rowErrors.push(
                `MCQ correct_answer_json.option "${caParsed.value.option}" not found in options`,
              );
            }
          }

          // NUMERIC validation
          if (qt === 'NUMERIC' && caParsed.value) {
            if (typeof caParsed.value.value !== 'number') {
              rowErrors.push('NUMERIC correct_answer_json.value must be a number');
            }
          }

          // ── difficulty ──
          const difficulty = toInt(row.difficulty) ?? 3;
          if (difficulty < 1 || difficulty > 5)
            rowErrors.push('difficulty must be 1..5');

          // ── tags ──
          const tags = splitTags(row.tags);

          // ── explanation ──
          const explanation = normalizeName(row.explanation) || null;

          // ── Bail on errors ──
          if (rowErrors.length > 0) {
            errors.push(
              ...rowErrors.map((m) => ({ row: rowIdx, message: m })),
            );
            skipped++;
            continue;
          }

          // ── Upsert by (bankId + subjectId + topicId + stem) ──
          if (!opts.dryRun) {
            const existing = await tx.question.findFirst({
              where: {
                bankId: bankId!,
                subjectId: subjectId!,
                topicId: topicId!,
                stem,
              },
            });

            if (existing) {
              await tx.question.update({
                where: { id: existing.id },
                data: {
                  subtopicId,
                  qType: qt as QType,
                  options: optParsed.value ?? Prisma.JsonNull,
                  correctAnswer: caParsed.value,
                  explanation,
                  difficulty,
                  tags,
                },
              });
              updated.questions++;
            } else {
              await tx.question.create({
                data: {
                  bankId: bankId!,
                  subjectId: subjectId!,
                  topicId: topicId!,
                  subtopicId,
                  qType: qt as QType,
                  stem,
                  options: optParsed.value ?? Prisma.JsonNull,
                  correctAnswer: caParsed.value,
                  explanation,
                  difficulty,
                  tags,
                },
              });
              created.questions++;
            }
          } else {
            created.questions++; // optimistic count in dry run
          }
        }
      };

      if (opts.dryRun) {
        await ops(this.prisma);
      } else {
        await this.prisma.$transaction(async (tx) => ops(tx));
      }
    }

    return {
      success: errors.length === 0,
      summary: { rows: rows.length, created, updated, skipped },
      errors,
    };
  }

  /* ================================================================
     TESTS
     ================================================================ */

  async importTests(
    rows: Record<string, string>[],
    opts: { dryRun: boolean },
  ): Promise<ImportResult & { testIdMap: Record<string, string> }> {
    const errors: RowError[] = [];
    const created = { tests: 0 };
    const updated = { tests: 0 };
    let skipped = 0;

    // Map external_id → real test id (for chaining with test-questions)
    const testIdMap: Record<string, string> = {};

    const chunks_ = chunk(rows, 500);

    for (const batch of chunks_) {
      const ops = async (tx: Prisma.TransactionClient | PrismaService) => {
        for (const row of batch) {
          const rowIdx = rows.indexOf(row) + 2;
          const rowErrors: string[] = [];

          const externalId = normalizeName(row.external_id);
          const name = normalizeName(row.name);
          if (!name) rowErrors.push('name is required');

          const mode = testModeFrom(row.mode);
          if (!mode) rowErrors.push('mode is required (MOCK, TOPIC, SECTION)');

          const timeLimitSec = toInt(row.time_limit_sec);
          if (timeLimitSec === null || timeLimitSec < 1)
            rowErrors.push('time_limit_sec is required and must be > 0');

          const nmParsed = safeParseJson(
            row.negative_marking_json,
            'negative_marking_json',
          );
          if (nmParsed.error) rowErrors.push(nmParsed.error);

          const cfgParsed = safeParseJson(row.config_json, 'config_json');
          if (cfgParsed.error) rowErrors.push(cfgParsed.error);

          const visibility = visibilityFrom(row.visibility) ?? 'PUBLIC';

          const scheduledAt = normalizeName(row.scheduled_at) || null;
          if (scheduledAt && isNaN(Date.parse(scheduledAt)))
            rowErrors.push('scheduled_at must be a valid ISO8601 date');

          if (rowErrors.length > 0) {
            errors.push(
              ...rowErrors.map((m) => ({ row: rowIdx, message: m })),
            );
            skipped++;
            continue;
          }

          if (!opts.dryRun) {
            // Try to find existing by external_id / (name+mode+timeLimitSec)
            let existing = externalId
              ? await tx.test.findFirst({
                  where: {
                    name: externalId, // We'll match by name containing external_id approach below
                  },
                })
              : null;

            // Fallback: match by (name + mode + timeLimitSec)
            if (!existing) {
              existing = await tx.test.findFirst({
                where: {
                  name: name,
                  mode: mode as TestMode,
                  timeLimitSec: timeLimitSec!,
                },
              });
            }

            if (existing) {
              await tx.test.update({
                where: { id: existing.id },
                data: {
                  name,
                  mode: mode as TestMode,
                  timeLimitSec: timeLimitSec!,
                  negativeMarking: nmParsed.value ?? { mcq: 0 },
                  config: cfgParsed.value ?? { numericTolerance: 0 },
                  visibility: visibility as TestVisibility,
                  scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
                },
              });
              testIdMap[externalId || name] = existing.id;
              updated.tests++;
            } else {
              const t = await tx.test.create({
                data: {
                  name,
                  mode: mode as TestMode,
                  timeLimitSec: timeLimitSec!,
                  negativeMarking: nmParsed.value ?? { mcq: 0 },
                  config: cfgParsed.value ?? { numericTolerance: 0 },
                  visibility: visibility as TestVisibility,
                  scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
                },
              });
              testIdMap[externalId || name] = t.id;
              created.tests++;
            }
          } else {
            testIdMap[externalId || name] = `dry-test-${externalId || name}`;
            created.tests++;
          }
        }
      };

      if (opts.dryRun) {
        await ops(this.prisma);
      } else {
        await this.prisma.$transaction(async (tx) => ops(tx));
      }
    }

    return {
      success: errors.length === 0,
      summary: { rows: rows.length, created, updated, skipped },
      errors,
      testIdMap,
    };
  }

  /* ================================================================
     TEST-QUESTIONS
     ================================================================ */

  async importTestQuestions(
    rows: Record<string, string>[],
    opts: { dryRun: boolean; testIdMap?: Record<string, string> },
  ): Promise<ImportResult> {
    const errors: RowError[] = [];
    const created = { test_questions: 0 };
    const updated = { test_questions: 0 };
    let skipped = 0;

    // Build external_id → test.id map from DB names as fallback
    const testNameToId = new Map<string, string>();
    for (const t of await this.prisma.test.findMany({
      select: { id: true, name: true },
    })) {
      testNameToId.set(t.name.toLowerCase(), t.id);
    }

    const questionIds = new Set<string>();
    for (const q of await this.prisma.question.findMany({
      select: { id: true },
    })) {
      questionIds.add(q.id);
    }

    const chunks_ = chunk(rows, 500);

    for (const batch of chunks_) {
      const ops = async (tx: Prisma.TransactionClient | PrismaService) => {
        for (const row of batch) {
          const rowIdx = rows.indexOf(row) + 2;
          const rowErrors: string[] = [];

          // Resolve test
          let testId = normalizeName(row.test_id) || null;
          if (!testId) {
            const extId = normalizeName(row.test_external_id);
            if (!extId) {
              rowErrors.push('test_id or test_external_id is required');
            } else {
              // Check the runtime map first (from combined import)
              testId = opts.testIdMap?.[extId] ?? null;
              // Fallback: try matching by name
              if (!testId) {
                testId = testNameToId.get(extId.toLowerCase()) ?? null;
              }
              if (!testId) rowErrors.push(`Test with external_id "${extId}" not found`);
            }
          }

          const questionId = normalizeName(row.question_id);
          if (!questionId) rowErrors.push('question_id is required');
          else if (!questionIds.has(questionId))
            rowErrors.push(`Question "${questionId}" not found`);

          const marks = toFloat(row.marks) ?? 1;

          if (rowErrors.length > 0) {
            errors.push(
              ...rowErrors.map((m) => ({ row: rowIdx, message: m })),
            );
            skipped++;
            continue;
          }

          if (!opts.dryRun) {
            // Upsert by unique (testId, questionId)
            const existing = await tx.testQuestion.findUnique({
              where: {
                testId_questionId: {
                  testId: testId!,
                  questionId,
                },
              },
            });

            if (existing) {
              await tx.testQuestion.update({
                where: { id: existing.id },
                data: { marks },
              });
              updated.test_questions++;
            } else {
              await tx.testQuestion.create({
                data: { testId: testId!, questionId, marks },
              });
              created.test_questions++;
            }
          } else {
            created.test_questions++;
          }
        }
      };

      if (opts.dryRun) {
        await ops(this.prisma);
      } else {
        await this.prisma.$transaction(async (tx) => ops(tx));
      }
    }

    return {
      success: errors.length === 0,
      summary: { rows: rows.length, created, updated, skipped },
      errors,
    };
  }
}
