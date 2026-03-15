import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { TestsService } from './tests.service';
import { CreateTestDto } from './dto/create-test.dto';
import { AddQuestionDto } from './dto/add-question.dto';
import { JwtAuthGuard } from '../common/guards/jwt.guard';

@UseGuards(JwtAuthGuard)
@Controller('tests')
export class TestsController {
  constructor(private readonly tests: TestsService) {}

  @Post()
  create(@Body() dto: CreateTestDto) {
    return this.tests.create(dto);
  }

  @Post(':id/questions')
  addQuestion(@Param('id') id: string, @Body() dto: AddQuestionDto) {
    return this.tests.addQuestion(id, dto.questionId, dto.marks);
  }

  @Get()
  list() {
    return this.tests.list();
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.tests.get(id);
  }
}
