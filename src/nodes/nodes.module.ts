import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { NodesController } from './nodes.controller';
import { NodesService } from './nodes.service';

@Module({
  imports: [PrismaModule],
  controllers: [NodesController],
  providers: [NodesService],
})
export class NodesModule {}
