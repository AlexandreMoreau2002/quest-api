import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { EdgesController } from './edges.controller';
import { EdgesService } from './edges.service';

@Module({
  imports: [PrismaModule],
  controllers: [EdgesController],
  providers: [EdgesService],
})
export class EdgesModule {}
