import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateNodeDto } from './dto/create-node.dto';
import { UpdateNodeDto } from './dto/update-node.dto';

@Injectable()
export class NodesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllForSpace(spaceId: string) {
    const space = await this.prisma.space.findUnique({ where: { id: spaceId }, select: { id: true } });
    if (space === null) {
      throw new NotFoundException(`Space with id "${spaceId}" was not found.`);
    }
    return this.prisma.node.findMany({ where: { spaceId }, orderBy: { createdAt: 'asc' } });
  }

  async create(spaceId: string, createNodeDto: CreateNodeDto) {
    const space = await this.prisma.space.findUnique({ where: { id: spaceId }, select: { id: true } });
    if (space === null) {
      throw new NotFoundException(`Space with id "${spaceId}" was not found.`);
    }

    try {
      return await this.prisma.node.create({
        data: {
          spaceId,
          type: createNodeDto.type,
          title: createNodeDto.title,
          description: createNodeDto.description,
          positionX: createNodeDto.positionX ?? 0,
          positionY: createNodeDto.positionY ?? 0,
        },
      });
    } catch (error) {
      if (
        (error instanceof Prisma.PrismaClientKnownRequestError || (error as Record<string, unknown>).code) &&
        (error as Record<string, unknown>).code === 'P2002'
      ) {
        throw new ConflictException('A node with this title already exists in this space.');
      }
      throw error;
    }
  }

  async update(nodeId: string, updateNodeDto: UpdateNodeDto) {
    try {
      return await this.prisma.node.update({ where: { id: nodeId }, data: updateNodeDto });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError || (error as Record<string, unknown>).code) {
        const code = (error as Record<string, unknown>).code;
        if (code === 'P2025') {
          throw new NotFoundException(`Node with id "${nodeId}" was not found.`);
        }
        if (code === 'P2002') {
          throw new ConflictException('A node with this title already exists in this space.');
        }
      }
      throw error;
    }
  }

  async remove(nodeId: string) {
    try {
      await this.prisma.node.delete({ where: { id: nodeId } });
    } catch (error) {
      if (
        (error instanceof Prisma.PrismaClientKnownRequestError || (error as Record<string, unknown>).code) &&
        (error as Record<string, unknown>).code === 'P2025'
      ) {
        throw new NotFoundException(`Node with id "${nodeId}" was not found.`);
      }
      throw error;
    }
  }

  async validate(nodeId: string) {
    const node = await this.prisma.node.findUnique({ where: { id: nodeId } });
    if (node === null) {
      throw new NotFoundException(`Node with id "${nodeId}" was not found.`);
    }
    if (node.type !== 'OBJECTIF') {
      throw new ConflictException('Only an OBJECTIF node can be validated.');
    }
    return this.prisma.node.update({
      where: { id: nodeId },
      data: { status: 'completed', validatedAt: new Date() },
    });
  }

  async progress(nodeId: string) {
    const node = await this.prisma.node.findUnique({ where: { id: nodeId } });
    if (node === null) {
      throw new NotFoundException(`Node with id "${nodeId}" was not found.`);
    }

    const spaceEdges = await this.prisma.edge.findMany({
      where: { targetNode: { spaceId: node.spaceId } },
      select: { sourceNodeId: true, targetNodeId: true },
    });
    const incomingBySource = new Map<string, string[]>();
    for (const edge of spaceEdges) {
      const sources = incomingBySource.get(edge.targetNodeId) ?? [];
      sources.push(edge.sourceNodeId);
      incomingBySource.set(edge.targetNodeId, sources);
    }

    const ancestorIds = new Set<string>();
    const pending = [...(incomingBySource.get(nodeId) ?? [])];
    while (pending.length > 0) {
      const currentId = pending.pop()!;
      if (ancestorIds.has(currentId)) continue;
      ancestorIds.add(currentId);
      pending.push(...(incomingBySource.get(currentId) ?? []));
    }

    if (ancestorIds.size === 0) {
      return { nodeId, totalAncestors: 0, completedAncestors: 0, percent: 0 };
    }

    const ancestors = await this.prisma.node.findMany({
      where: { id: { in: [...ancestorIds] } },
      select: { status: true },
    });
    const completedAncestors = ancestors.filter((ancestor) => ancestor.status === 'completed').length;

    return {
      nodeId,
      totalAncestors: ancestors.length,
      completedAncestors,
      percent: Math.round((completedAncestors / ancestors.length) * 100),
    };
  }
}
