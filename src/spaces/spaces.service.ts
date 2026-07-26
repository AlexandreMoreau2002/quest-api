import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SpacesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.space.findMany({ orderBy: { name: 'asc' } });
  }

  async findGraph(spaceId: string) {
    const space = await this.prisma.space.findUnique({
      where: { id: spaceId },
      include: {
        nodes: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (space === null) {
      throw new NotFoundException(`Space with id "${spaceId}" was not found.`);
    }

    const edges = await this.prisma.edge.findMany({ where: { sourceNode: { spaceId } } });

    return { id: space.id, name: space.name, nodes: space.nodes, edges };
  }
}
