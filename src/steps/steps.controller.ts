import { Body, Controller, Delete, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { CreateStepDto } from './dto/create-step.dto';
import { UpdateStepDto } from './dto/update-step.dto';
import { StepsService } from './steps.service';

@Controller()
export class StepsController {
  constructor(private readonly stepsService: StepsService) {}

  @Post('quests/:questId/steps')
  create(@Param('questId', ParseUUIDPipe) questId: string, @Body() createStepDto: CreateStepDto) {
    return this.stepsService.create(questId, createStepDto);
  }

  @Patch('steps/:stepId')
  update(@Param('stepId', ParseUUIDPipe) stepId: string, @Body() updateStepDto: UpdateStepDto) {
    return this.stepsService.update(stepId, updateStepDto);
  }

  @Delete('steps/:stepId')
  @HttpCode(204)
  async remove(@Param('stepId', ParseUUIDPipe) stepId: string) {
    await this.stepsService.remove(stepId);
  }
}
