import { Transform, Type } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { NodeStatus } from '@prisma/client';
import { AtLeastOneOf } from '../../common/at-least-one-of.decorator';

function trim(value: unknown) {
  return typeof value === 'string' ? value.trim() : value;
}

export class UpdateNodeDto {
  @Transform(({ value }) => trim(value))
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  title?: string;

  @Transform(({ value }) => trim(value))
  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(NodeStatus)
  status?: NodeStatus;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  positionX?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  positionY?: number;

  @AtLeastOneOf(['title', 'description', 'status', 'positionX', 'positionY'])
  private readonly _atLeastOneField?: never;
}
