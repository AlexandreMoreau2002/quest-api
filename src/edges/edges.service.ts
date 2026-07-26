import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEdgeDto } from './dto/create-edge.dto';

@Injectable()
export class EdgesService {
  constructor(private readonly prisma: PrismaService) {}

  findAllForSpace(spaceId: string) {
    return this.prisma.edge.findMany({ where: { sourceNode: { spaceId } } });
  }

  async create(spaceId: string, createEdgeDto: CreateEdgeDto) {
    if (createEdgeDto.sourceNodeId === createEdgeDto.targetNodeId) {
      throw new ConflictException('A node cannot link to itself.');
    }

    const nodes = await this.prisma.node.findMany({
      where: { id: { in: [createEdgeDto.sourceNodeId, createEdgeDto.targetNodeId] } },
      select: { id: true, spaceId: true },
    });
    if (nodes.length !== 2 || nodes.some((node) => node.spaceId !== spaceId)) {
      throw new NotFoundException('Both nodes must exist and belong to this space.');
    }

    const wouldCycle = await this.createsCycle(spaceId, createEdgeDto.sourceNodeId, createEdgeDto.targetNodeId);
    if (wouldCycle) {
      throw new ConflictException('This link would create a cycle in the graph.');
    }

    try {
      return await this.prisma.edge.create({
        data: { sourceNodeId: createEdgeDto.sourceNodeId, targetNodeId: createEdgeDto.targetNodeId },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('This link already exists.');
      }
      throw error;
    }
  }

  async remove(edgeId: string) {
    try {
      await this.prisma.edge.delete({ where: { id: edgeId } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException(`Edge with id "${edgeId}" was not found.`);
      }
      throw error;
    }
  }

  // A new edge source -> target would create a cycle if target can already
  // reach source through existing edges (adding source -> target would then
  // close the loop). Node.progress() assumes a DAG, so this must be rejected
  // at write time rather than handled defensively at read time.
  private async createsCycle(spaceId: string, sourceNodeId: string, targetNodeId: string): Promise<boolean> {
    const edges = await this.prisma.edge.findMany({
      where: { sourceNode: { spaceId } },
      select: { sourceNodeId: true, targetNodeId: true },
    });
    const outgoingByNode = new Map<string, string[]>();
    for (const edge of edges) {
      const targets = outgoingByNode.get(edge.sourceNodeId) ?? [];
      targets.push(edge.targetNodeId);
      outgoingByNode.set(edge.sourceNodeId, targets);
    }

    const visited = new Set<string>();
    const pending = [targetNodeId];
    while (pending.length > 0) {
      const currentId = pending.pop()!;
      if (currentId === sourceNodeId) return true;
      if (visited.has(currentId)) continue;
      visited.add(currentId);
      pending.push(...(outgoingByNode.get(currentId) ?? []));
    }
    return false;
  }
}
