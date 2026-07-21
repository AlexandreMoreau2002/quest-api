import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { QuestsController } from './quests.controller';
import { QuestsService } from './quests.service';

@Module({
  imports: [PrismaModule],
  controllers: [QuestsController],
  providers: [QuestsService],
})
export class QuestsModule {}
