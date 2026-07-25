import { Transform } from 'class-transformer';
import { ArrayNotEmpty, IsArray, IsNotEmpty, IsOptional, IsString } from 'class-validator';

function trim(value: unknown) {
  return typeof value === 'string' ? value.trim() : value;
}

export class CreateQuestDto {
  @Transform(({ value }) => trim(value))
  @IsString()
  @IsNotEmpty()
  title!: string;

  @Transform(({ value }) => trim(value))
  @IsOptional()
  @IsString()
  description?: string;

  @Transform(({ value }) => (Array.isArray(value) ? value.map(trim) : value))
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  steps!: string[];
}
