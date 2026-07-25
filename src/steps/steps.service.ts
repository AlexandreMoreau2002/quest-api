import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateStepDto } from './dto/create-step.dto';
import { UpdateStepDto } from './dto/update-step.dto';

@Injectable()
export class StepsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(questId: string, createStepDto: CreateStepDto) {
    const quest = await this.prisma.quest.findUnique({ where: { id: questId }, select: { id: true } });
    if (quest === null) {
      throw new NotFoundException(`Quest with id "${questId}" was not found.`);
    }

    if (createStepDto.parentStepId !== undefined) {
      const parent = await this.prisma.step.findUnique({
        where: { id: createStepDto.parentStepId },
        select: { questId: true },
      });
      if (parent === null || parent.questId !== questId) {
        throw new ConflictException('The parent step must belong to this quest.');
      }
    }

    try {
      return await this.prisma.step.create({
        data: {
          questId,
          title: createStepDto.title,
          parentStepId: createStepDto.parentStepId,
          order: createStepDto.order,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('A step with this title already exists under the same parent.');
      }
      throw error;
    }
  }

  async update(stepId: string, updateStepDto: UpdateStepDto) {
    if (updateStepDto.parentStepId !== undefined) {
      if (updateStepDto.parentStepId === stepId) {
        throw new ConflictException('A step cannot be its own parent.');
      }

      const [step, parent] = await Promise.all([
        this.prisma.step.findUnique({ where: { id: stepId }, select: { questId: true } }),
        this.prisma.step.findUnique({ where: { id: updateStepDto.parentStepId }, select: { questId: true } }),
      ]);

      if (step === null) {
        throw new NotFoundException(`Step with id "${stepId}" was not found.`);
      }
      if (parent === null || parent.questId !== step.questId) {
        throw new ConflictException('The parent step must belong to the same quest.');
      }
    }

    try {
      return await this.prisma.step.update({
        where: { id: stepId },
        data: updateStepDto,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') {
          throw new NotFoundException(`Step with id "${stepId}" was not found.`);
        }
        if (error.code === 'P2002') {
          throw new ConflictException('A step with this title already exists under the same parent.');
        }
      }
      throw error;
    }
  }

  async remove(stepId: string) {
    await this.prisma.$transaction(async (transaction) => {
      const step = await transaction.step.findUnique({
        where: { id: stepId },
        select: { id: true, questId: true },
      });
      if (step === null) {
        throw new NotFoundException(`Step with id "${stepId}" was not found.`);
      }

      const questSteps = await transaction.step.findMany({
        where: { questId: step.questId },
        select: { id: true, parentStepId: true },
      });
      const childIdsByParentId = new Map<string, string[]>();
      for (const questStep of questSteps) {
        if (questStep.parentStepId === null) {
          continue;
        }
        const childIds = childIdsByParentId.get(questStep.parentStepId) ?? [];
        childIds.push(questStep.id);
        childIdsByParentId.set(questStep.parentStepId, childIds);
      }

      const descendantIds = new Set<string>([step.id]);
      const pendingIds = [step.id];
      while (pendingIds.length > 0) {
        const parentId = pendingIds.pop();
        if (parentId === undefined) {
          continue;
        }
        for (const childId of childIdsByParentId.get(parentId) ?? []) {
          if (!descendantIds.has(childId)) {
            descendantIds.add(childId);
            pendingIds.push(childId);
          }
        }
      }

      await transaction.step.deleteMany({ where: { id: { in: [...descendantIds] } } });
    });
  }
}
