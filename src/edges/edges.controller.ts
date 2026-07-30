import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { CreateEdgeDto } from './dto/create-edge.dto';
import { EdgesService } from './edges.service';

@Controller()
export class EdgesController {
  constructor(private readonly edgesService: EdgesService) {}

  @Get('spaces/:spaceId/edges')
  findAllForSpace(@Param('spaceId', ParseUUIDPipe) spaceId: string) {
    return this.edgesService.findAllForSpace(spaceId);
  }

  @Post('spaces/:spaceId/edges')
  create(@Param('spaceId', ParseUUIDPipe) spaceId: string, @Body() createEdgeDto: CreateEdgeDto) {
    return this.edgesService.create(spaceId, createEdgeDto);
  }

  @Delete('edges/:edgeId')
  @HttpCode(204)
  async remove(@Param('edgeId', ParseUUIDPipe) edgeId: string) {
    await this.edgesService.remove(edgeId);
  }
}
