import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
import { UpdateQuestDto } from './dto/update-quest.dto';
import { QuestsService } from './quests.service';

@Controller('quests')
export class QuestsController {
  constructor(private readonly questsService: QuestsService) {}

  @Get(':questId')
  findOne(@Param('questId', ParseUUIDPipe) questId: string) {
    return this.questsService.findOne(questId);
  }

  @Patch(':questId')
  update(@Param('questId', ParseUUIDPipe) questId: string, @Body() updateQuestDto: UpdateQuestDto) {
    return this.questsService.update(questId, updateQuestDto);
  }

  @Delete(':questId')
  @HttpCode(204)
  async remove(@Param('questId', ParseUUIDPipe) questId: string) {
    await this.questsService.remove(questId);
  }
}
