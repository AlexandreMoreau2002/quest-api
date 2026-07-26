import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { SpacesService } from './spaces.service';

@Controller('spaces')
export class SpacesController {
  constructor(private readonly spacesService: SpacesService) {}

  @Get()
  findAll() {
    return this.spacesService.findAll();
  }

  @Get(':spaceId/graph')
  findGraph(@Param('spaceId', ParseUUIDPipe) spaceId: string) {
    return this.spacesService.findGraph(spaceId);
  }
}
