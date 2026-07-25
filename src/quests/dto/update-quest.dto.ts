import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { AtLeastOneOf } from '../../common/at-least-one-of.decorator';

function trim(value: unknown) {
  return typeof value === 'string' ? value.trim() : value;
}

export class UpdateQuestDto {
  @Transform(({ value }) => trim(value))
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  title?: string;

  @Transform(({ value }) => trim(value))
  @IsOptional()
  @IsString()
  description?: string;

  @AtLeastOneOf(['title', 'description'])
  private readonly _atLeastOneField?: never;
}
