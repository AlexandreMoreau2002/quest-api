import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { buildStepForest } from '../steps/step-tree';
import { CreateQuestDto } from './dto/create-quest.dto';

const stepOrder = [{ order: 'asc' as const }, { createdAt: 'asc' as const }];

@Injectable()
export class SpacesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.space.findMany({ orderBy: { name: 'asc' } });
  }

  async findMap(spaceId: string) {
    const space = await this.prisma.space.findUnique({
      where: { id: spaceId },
      include: {
        quests: {
          orderBy: { createdAt: 'asc' },
          include: { steps: { orderBy: stepOrder } },
        },
      },
    });
    if (space === null) {
      throw new NotFoundException(`Space with id "${spaceId}" was not found.`);
    }

    return {
      ...space,
      quests: space.quests.map((quest) => ({ ...quest, steps: buildStepForest(quest.steps) })),
    };
  }

  async createQuest(spaceId: string, createQuestDto: CreateQuestDto) {
    const space = await this.prisma.space.findUnique({ where: { id: spaceId }, select: { id: true } });
    if (space === null) {
      throw new NotFoundException(`Space with id "${spaceId}" was not found.`);
    }

    try {
      const quest = await this.prisma.quest.create({
        data: {
          spaceId,
          title: createQuestDto.title,
          description: createQuestDto.description,
          steps: {
            create: createQuestDto.steps.map((title, order) => ({ title, order })),
          },
        },
      });
      return this.findQuestWithSteps(quest.id);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('A quest with this title already exists in this space.');
      }
      throw error;
    }
  }

  private async findQuestWithSteps(questId: string) {
    const quest = await this.prisma.quest.findUnique({
      where: { id: questId },
      include: { steps: { orderBy: stepOrder } },
    });
    if (quest === null) {
      throw new NotFoundException(`Quest with id "${questId}" was not found.`);
    }
    return { ...quest, steps: buildStepForest(quest.steps) };
  }
}
