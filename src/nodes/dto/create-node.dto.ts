import { Transform, Type } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { NodeType } from '@prisma/client';

function trim(value: unknown) {
  return typeof value === 'string' ? value.trim() : value;
}

export class CreateNodeDto {
  @IsEnum(NodeType)
  type!: NodeType;

  @Transform(({ value }) => trim(value))
  @IsString()
  @IsNotEmpty()
  title!: string;

  @Transform(({ value }) => trim(value))
  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  positionX?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  positionY?: number;
}
