import { IsUUID, IsNumber, IsOptional, Min } from 'class-validator';

export class AddQuestionDto {
  @IsUUID()
  questionId: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  marks?: number;
}
