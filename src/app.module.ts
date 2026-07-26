import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { SpacesModule } from './spaces/spaces.module';
import { NodesModule } from './nodes/nodes.module';
import { EdgesModule } from './edges/edges.module';

@Module({
  imports: [PrismaModule, SpacesModule, NodesModule, EdgesModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
