import { IsOptional, IsString } from 'class-validator';
import { Transform } from 'class-transformer';

export class ImportQueryDto {
  /** When true, validate only — no DB writes. */
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  dryRun?: boolean;

  /** CSV column delimiter (default: ','). Ignored for XLSX. */
  @IsOptional()
  @IsString()
  delimiter?: string;

  /** File encoding (default: 'utf-8'). Ignored for XLSX. */
  @IsOptional()
  @IsString()
  encoding?: string;
}
