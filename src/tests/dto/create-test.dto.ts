import {
  IsString,
  IsEnum,
  IsInt,
  IsOptional,
  IsObject,
  IsDateString,
  Min,
} from 'class-validator';

export class CreateTestDto {
  @IsString()
  name: string;

  @IsEnum(['MOCK', 'TOPIC', 'SECTION'])
  mode: 'MOCK' | 'TOPIC' | 'SECTION';

  @IsInt()
  @Min(1)
  timeLimitSec: number;

  @IsObject()
  @IsOptional()
  negativeMarking?: Record<string, any>;

  @IsObject()
  @IsOptional()
  config?: Record<string, any>;

  @IsEnum(['PUBLIC', 'PRIVATE'])
  @IsOptional()
  visibility?: 'PUBLIC' | 'PRIVATE';

  @IsDateString()
  @IsOptional()
  scheduledAt?: string;
}
