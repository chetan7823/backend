import { IsObject, IsOptional } from 'class-validator';

export class SubmitAttemptDto {
  @IsObject()
  responses: Record<string, any>;

  @IsObject()
  @IsOptional()
  times?: Record<string, number>;
}
