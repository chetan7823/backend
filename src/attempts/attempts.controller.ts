import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AttemptsService } from './attempts.service';
import { SubmitAttemptDto } from './dto/submit-attempt.dto';
import { JwtAuthGuard } from '../common/guards/jwt.guard';
import { Request } from 'express';

@UseGuards(JwtAuthGuard)
@Controller()
export class AttemptsController {
  constructor(private readonly attempts: AttemptsService) {}

  @Post('tests/:id/attempts/start')
  start(@Param('id') testId: string, @Req() req: Request) {
    const user = (req as any).user;
    return this.attempts.start(testId, user.sub);
  }

  @Post('attempts/:id/submit')
  submit(
    @Param('id') attemptId: string,
    @Body() dto: SubmitAttemptDto,
    @Req() req: Request,
  ) {
    const user = (req as any).user;
    return this.attempts.submit(attemptId, user.sub, dto);
  }

  @Get('attempts/:id/report')
  report(@Param('id') attemptId: string, @Req() req: Request) {
    const user = (req as any).user;
    return this.attempts.report(attemptId, user.sub);
  }
}
