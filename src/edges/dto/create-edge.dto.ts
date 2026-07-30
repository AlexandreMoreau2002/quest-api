import { IsUUID } from 'class-validator';

export class CreateEdgeDto {
  @IsUUID()
  sourceNodeId!: string;

  @IsUUID()
  targetNodeId!: string;
}
