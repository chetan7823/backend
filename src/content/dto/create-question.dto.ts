import {
  IsString,
  IsUUID,
  IsEnum,
  IsOptional,
  IsObject,
  IsInt,
  Min,
  Max,
  MaxLength,
  IsArray,
} from 'class-validator';

export class CreateQuestionDto {
  @IsUUID()
  bankId: string;

  @IsUUID()
  subjectId: string;

  @IsUUID()
  topicId: string;

  @IsUUID()
  @IsOptional()
  subtopicId?: string;

  @IsEnum(['MCQ', 'NUMERIC', 'PASSAGE'])
  qType: 'MCQ' | 'NUMERIC' | 'PASSAGE';

  @IsString()
  @MaxLength(5000)
  stem: string;

  @IsObject()
  @IsOptional()
  options?: Record<string, any>;

  @IsObject()
  correctAnswer: Record<string, any>;

  @IsString()
  @IsOptional()
  explanation?: string;

  @IsInt()
  @Min(1)
  @Max(5)
  @IsOptional()
  difficulty?: number;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];
}
