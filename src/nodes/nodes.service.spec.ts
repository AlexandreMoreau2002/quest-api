import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { NodeStatus, NodeType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NodesService } from './nodes.service';

describe('NodesService', () => {
  let service: NodesService;
  const prisma = {
    space: { findUnique: jest.fn() },
    node: { create: jest.fn(), update: jest.fn(), delete: jest.fn(), findMany: jest.fn(), findUnique: jest.fn() },
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [NodesService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(NodesService);
  });

  it('throws NotFoundException when the space does not exist', async () => {
    prisma.space.findUnique.mockResolvedValue(null);
    await expect(
      service.create('missing-space', { type: NodeType.ETAPE, title: 'Test' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('creates a node scoped to its space', async () => {
    prisma.space.findUnique.mockResolvedValue({ id: 'space-1' });
    prisma.node.create.mockResolvedValue({ id: 'node-1', spaceId: 'space-1', type: NodeType.ETAPE, title: 'Test', status: NodeStatus.active });

    const result = await service.create('space-1', { type: NodeType.ETAPE, title: 'Test' });

    expect(prisma.node.create).toHaveBeenCalledWith({
      data: { spaceId: 'space-1', type: NodeType.ETAPE, title: 'Test', description: undefined, positionX: 0, positionY: 0 },
    });
    expect(result).toEqual(expect.objectContaining({ id: 'node-1' }));
  });

  it('wraps a duplicate title into a ConflictException', async () => {
    prisma.space.findUnique.mockResolvedValue({ id: 'space-1' });
    prisma.node.create.mockRejectedValue({ code: 'P2002', constructor: { name: 'PrismaClientKnownRequestError' } });
    await expect(service.create('space-1', { type: NodeType.ETAPE, title: 'Test' })).rejects.toThrow(ConflictException);
  });
});
