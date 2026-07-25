import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { QuestsModule } from './quests/quests.module';
import { SpacesModule } from './spaces/spaces.module';
import { StepsModule } from './steps/steps.module';

@Module({
  imports: [PrismaModule, SpacesModule, QuestsModule, StepsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
