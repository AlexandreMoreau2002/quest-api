import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { CreateQuestDto } from './dto/create-quest.dto';
import { SpacesService } from './spaces.service';

@Controller('spaces')
export class SpacesController {
  constructor(private readonly spacesService: SpacesService) {}

  @Get()
  findAll() {
    return this.spacesService.findAll();
  }

  @Get(':spaceId/map')
  findMap(@Param('spaceId', ParseUUIDPipe) spaceId: string) {
    return this.spacesService.findMap(spaceId);
  }

  @Post(':spaceId/quests')
  createQuest(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() createQuestDto: CreateQuestDto,
  ) {
    return this.spacesService.createQuest(spaceId, createQuestDto);
  }
}
