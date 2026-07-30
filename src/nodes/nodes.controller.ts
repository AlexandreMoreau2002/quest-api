import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { CreateNodeDto } from './dto/create-node.dto';
import { UpdateNodeDto } from './dto/update-node.dto';
import { NodesService } from './nodes.service';

@Controller()
export class NodesController {
  constructor(private readonly nodesService: NodesService) {}

  @Get('spaces/:spaceId/nodes')
  findAllForSpace(@Param('spaceId', ParseUUIDPipe) spaceId: string) {
    return this.nodesService.findAllForSpace(spaceId);
  }

  @Post('spaces/:spaceId/nodes')
  create(@Param('spaceId', ParseUUIDPipe) spaceId: string, @Body() createNodeDto: CreateNodeDto) {
    return this.nodesService.create(spaceId, createNodeDto);
  }

  @Patch('nodes/:nodeId')
  update(@Param('nodeId', ParseUUIDPipe) nodeId: string, @Body() updateNodeDto: UpdateNodeDto) {
    return this.nodesService.update(nodeId, updateNodeDto);
  }

  @Delete('nodes/:nodeId')
  @HttpCode(204)
  async remove(@Param('nodeId', ParseUUIDPipe) nodeId: string) {
    await this.nodesService.remove(nodeId);
  }

  @Post('nodes/:nodeId/validate')
  validate(@Param('nodeId', ParseUUIDPipe) nodeId: string) {
    return this.nodesService.validate(nodeId);
  }

  @Get('nodes/:nodeId/progress')
  progress(@Param('nodeId', ParseUUIDPipe) nodeId: string) {
    return this.nodesService.progress(nodeId);
  }
}
