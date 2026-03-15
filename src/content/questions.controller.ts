import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { QuestionsService } from './questions.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { JwtAuthGuard } from '../common/guards/jwt.guard';
import { IsString } from 'class-validator';

class CreateBankDto {
  @IsString()
  name: string;
}

@UseGuards(JwtAuthGuard)
@Controller()
export class QuestionsController {
  constructor(private readonly qs: QuestionsService) {}

  /* ── Banks ── */

  @Post('question-banks')
  createBank(@Body() dto: CreateBankDto) {
    return this.qs.createBank(dto.name);
  }

  @Get('question-banks')
  listBanks() {
    return this.qs.listBanks();
  }

  /* ── Questions ── */

  @Post('questions')
  createQuestion(@Body() dto: CreateQuestionDto) {
    return this.qs.createQuestion(dto);
  }

  @Get('questions')
  listQuestions(
    @Query('topicId') topicId?: string,
    @Query('difficulty') difficulty?: string,
    @Query('qType') qType?: string,
    @Query('search') search?: string,
  ) {
    return this.qs.list({
      topicId,
      difficulty: difficulty ? +difficulty : undefined,
      qType,
      search,
    });
  }

  @Patch('questions/:id')
  updateQuestion(@Param('id') id: string, @Body() dto: any) {
    return this.qs.update(id, dto);
  }
}
