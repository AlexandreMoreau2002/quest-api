import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { EdgesService } from './edges.service';

describe('EdgesService', () => {
  let service: EdgesService;
  const prisma = {
    node: { findMany: jest.fn() },
    edge: { create: jest.fn(), delete: jest.fn(), findMany: jest.fn() },
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [EdgesService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(EdgesService);
  });

  it('rejects an edge whose nodes do not both exist', async () => {
    prisma.node.findMany.mockResolvedValue([{ id: 'a', spaceId: 'space-1' }]);
    await expect(service.create('space-1', { sourceNodeId: 'a', targetNodeId: 'missing' }))
      .rejects.toThrow(NotFoundException);
  });

  it('rejects a self-loop', async () => {
    prisma.node.findMany.mockResolvedValue([{ id: 'a', spaceId: 'space-1' }]);
    await expect(service.create('space-1', { sourceNodeId: 'a', targetNodeId: 'a' }))
      .rejects.toThrow(ConflictException);
  });

  it('rejects an edge that would create a cycle', async () => {
    prisma.node.findMany.mockResolvedValue([
      { id: 'a', spaceId: 'space-1' },
      { id: 'b', spaceId: 'space-1' },
    ]);
    // b -> a already exists; creating a -> b would close a cycle.
    prisma.edge.findMany.mockResolvedValue([{ sourceNodeId: 'b', targetNodeId: 'a' }]);
    await expect(service.create('space-1', { sourceNodeId: 'a', targetNodeId: 'b' }))
      .rejects.toThrow(ConflictException);
  });

  it('creates the edge when everything is valid', async () => {
    prisma.node.findMany.mockResolvedValue([
      { id: 'a', spaceId: 'space-1' },
      { id: 'b', spaceId: 'space-1' },
    ]);
    prisma.edge.findMany.mockResolvedValue([]);
    prisma.edge.create.mockResolvedValue({ id: 'edge-1', sourceNodeId: 'a', targetNodeId: 'b' });

    const result = await service.create('space-1', { sourceNodeId: 'a', targetNodeId: 'b' });

    expect(prisma.edge.create).toHaveBeenCalledWith({ data: { sourceNodeId: 'a', targetNodeId: 'b' } });
    expect(result).toEqual(expect.objectContaining({ id: 'edge-1' }));
  });

  it('wraps a duplicate edge into a ConflictException', async () => {
    prisma.node.findMany.mockResolvedValue([
      { id: 'a', spaceId: 'space-1' },
      { id: 'b', spaceId: 'space-1' },
    ]);
    prisma.edge.findMany.mockResolvedValue([]);
    const error = { code: 'P2002' } as Record<string, unknown>;
    Object.setPrototypeOf(error, Prisma.PrismaClientKnownRequestError.prototype);
    prisma.edge.create.mockRejectedValue(error);
    await expect(service.create('space-1', { sourceNodeId: 'a', targetNodeId: 'b' }))
      .rejects.toThrow(ConflictException);
  });

  it('rejects an edge when nodes exist but in different spaces', async () => {
    prisma.node.findMany.mockResolvedValue([
      { id: 'a', spaceId: 'space-1' },
      { id: 'b', spaceId: 'space-2' },
    ]);
    await expect(service.create('space-1', { sourceNodeId: 'a', targetNodeId: 'b' }))
      .rejects.toThrow(NotFoundException);
  });

  it('throws NotFoundException when removing a non-existent edge', async () => {
    const error = { code: 'P2025' } as Record<string, unknown>;
    Object.setPrototypeOf(error, Prisma.PrismaClientKnownRequestError.prototype);
    prisma.edge.delete.mockRejectedValue(error);
    await expect(service.remove('missing-edge')).rejects.toThrow(NotFoundException);
  });
});
