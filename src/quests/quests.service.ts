import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { buildStepForest } from '../steps/step-tree';
import { UpdateQuestDto } from './dto/update-quest.dto';

const stepOrder = [{ order: 'asc' as const }, { createdAt: 'asc' as const }];

@Injectable()
export class QuestsService {
  constructor(private readonly prisma: PrismaService) {}

  async findOne(questId: string) {
    const quest = await this.prisma.quest.findUnique({
      where: { id: questId },
      include: { steps: { orderBy: stepOrder } },
    });
    if (quest === null) {
      throw new NotFoundException(`Quest with id "${questId}" was not found.`);
    }
    return { ...quest, steps: buildStepForest(quest.steps) };
  }

  async update(questId: string, updateQuestDto: UpdateQuestDto) {
    try {
      const quest = await this.prisma.quest.update({
        where: { id: questId },
        data: {
          title: updateQuestDto.title,
          description: updateQuestDto.description,
        },
      });
      return this.findOne(quest.id);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') {
          throw new NotFoundException(`Quest with id "${questId}" was not found.`);
        }
        if (error.code === 'P2002') {
          throw new ConflictException('A quest with this title already exists in this space.');
        }
      }
      throw error;
    }
  }

  async remove(questId: string) {
    try {
      await this.prisma.quest.delete({ where: { id: questId } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException(`Quest with id "${questId}" was not found.`);
      }
      throw error;
    }
  }
}
