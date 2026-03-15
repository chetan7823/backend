import {
  Controller,
  Get,
  Param,
  Post,
  Query,
  Res,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import {
  FileInterceptor,
  FileFieldsInterceptor,
} from '@nestjs/platform-express';
import { Response } from 'express';
import { AdminImportService } from './admin-import.service';
import { ImportQueryDto } from './dto/import-query.dto';

const FILE_LIMITS = { fileSize: 10 * 1024 * 1024 }; // 10 MB

@Controller('admin/import')
export class AdminImportController {
  constructor(private readonly svc: AdminImportService) {}

  /* ================================================================
     TEMPLATE DOWNLOADS
     ================================================================ */

  @Get('templates/:type')
  getTemplate(@Param('type') type: string, @Res() res: Response) {
    const { filename, content } = this.svc.getTemplate(type);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filename}"`,
    );
    return res.send(content);
  }

  /* ================================================================
     SUBJECTS / TOPICS / SUBTOPICS
     ================================================================ */

  @Post('subjects-topics')
  @UseInterceptors(FileInterceptor('file', { limits: FILE_LIMITS }))
  async importSubjectsTopics(
    @UploadedFile() file: Express.Multer.File,
    @Query() q: ImportQueryDto,
  ) {
    this.ensureFile(file);
    const rows = this.svc.parseFile(file, q);
    return this.svc.importSubjectsTopics(rows, {
      dryRun: q.dryRun ?? false,
    });
  }

  /* ================================================================
     QUESTION BANKS
     ================================================================ */

  @Post('question-banks')
  @UseInterceptors(FileInterceptor('file', { limits: FILE_LIMITS }))
  async importQuestionBanks(
    @UploadedFile() file: Express.Multer.File,
    @Query() q: ImportQueryDto,
  ) {
    this.ensureFile(file);
    const rows = this.svc.parseFile(file, q);
    return this.svc.importQuestionBanks(rows, {
      dryRun: q.dryRun ?? false,
    });
  }

  /* ================================================================
     QUESTIONS
     ================================================================ */

  @Post('questions')
  @UseInterceptors(FileInterceptor('file', { limits: FILE_LIMITS }))
  async importQuestions(
    @UploadedFile() file: Express.Multer.File,
    @Query() q: ImportQueryDto,
  ) {
    this.ensureFile(file);
    const rows = this.svc.parseFile(file, q);
    return this.svc.importQuestions(rows, {
      dryRun: q.dryRun ?? false,
    });
  }

  /* ================================================================
     TESTS
     ================================================================ */

  @Post('tests')
  @UseInterceptors(FileInterceptor('file', { limits: FILE_LIMITS }))
  async importTests(
    @UploadedFile() file: Express.Multer.File,
    @Query() q: ImportQueryDto,
  ) {
    this.ensureFile(file);
    const rows = this.svc.parseFile(file, q);
    const result = await this.svc.importTests(rows, {
      dryRun: q.dryRun ?? false,
    });
    // Omit internal testIdMap from the response
    const { testIdMap: _, ...response } = result;
    return response;
  }

  /* ================================================================
     TEST-QUESTIONS
     ================================================================ */

  @Post('test-questions')
  @UseInterceptors(FileInterceptor('file', { limits: FILE_LIMITS }))
  async importTestQuestions(
    @UploadedFile() file: Express.Multer.File,
    @Query() q: ImportQueryDto,
  ) {
    this.ensureFile(file);
    const rows = this.svc.parseFile(file, q);
    return this.svc.importTestQuestions(rows, {
      dryRun: q.dryRun ?? false,
    });
  }

  /* ================================================================
     COMBINED: TESTS + TEST-QUESTIONS in one call
     ================================================================ */

  @Post('tests-with-mapping')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'tests', maxCount: 1 },
        { name: 'test_questions', maxCount: 1 },
      ],
      { limits: FILE_LIMITS },
    ),
  )
  async importTestsWithMapping(
    @UploadedFiles()
    files: {
      tests?: Express.Multer.File[];
      test_questions?: Express.Multer.File[];
    },
    @Query() q: ImportQueryDto,
  ) {
    const testsFile = files?.tests?.[0];
    const tqFile = files?.test_questions?.[0];
    if (!testsFile)
      throw new BadRequestException('Missing "tests" file field');

    const dryRun = q.dryRun ?? false;

    // 1. Import tests
    const testsRows = this.svc.parseFile(testsFile, q);
    const testsResult = await this.svc.importTests(testsRows, { dryRun });

    // 2. Import test-questions (if provided)
    let tqResult: any = null;
    if (tqFile) {
      const tqRows = this.svc.parseFile(tqFile, q);
      tqResult = await this.svc.importTestQuestions(tqRows, {
        dryRun,
        testIdMap: testsResult.testIdMap,
      });
    }

    return {
      tests: {
        success: testsResult.success,
        summary: testsResult.summary,
        errors: testsResult.errors,
      },
      testQuestions: tqResult,
    };
  }

  /* ── Helper ── */

  private ensureFile(file: Express.Multer.File | undefined) {
    if (!file) {
      throw new BadRequestException(
        'No file uploaded. Use multipart/form-data with field name "file".',
      );
    }
  }
}
