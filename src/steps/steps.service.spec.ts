import { Test } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StepsService } from './steps.service';

describe('StepsService.update — re-parenting', () => {
  let service: StepsService;
  const prisma = {
    step: {
      update: jest.fn(),
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [StepsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(StepsService);
  });

  it('rejects re-parenting to a step from a different quest', async () => {
    prisma.step.findUnique
      .mockResolvedValueOnce({ id: 'step-1', questId: 'quest-a' })
      .mockResolvedValueOnce({ id: 'step-2', questId: 'quest-b' });

    await expect(service.update('step-1', { parentStepId: 'step-2' })).rejects.toThrow(ConflictException);
    expect(prisma.step.update).not.toHaveBeenCalled();
  });

  it('rejects re-parenting a step to itself', async () => {
    prisma.step.findUnique.mockResolvedValueOnce({ id: 'step-1', questId: 'quest-a' });

    await expect(service.update('step-1', { parentStepId: 'step-1' })).rejects.toThrow(ConflictException);
    expect(prisma.step.update).not.toHaveBeenCalled();
  });

  it('allows re-parenting within the same quest', async () => {
    prisma.step.findUnique
      .mockResolvedValueOnce({ id: 'step-1', questId: 'quest-a' })
      .mockResolvedValueOnce({ id: 'step-2', questId: 'quest-a' });
    prisma.step.update.mockResolvedValueOnce({ id: 'step-1', parentStepId: 'step-2' });

    const result = await service.update('step-1', { parentStepId: 'step-2' });

    expect(result).toEqual({ id: 'step-1', parentStepId: 'step-2' });
    expect(prisma.step.update).toHaveBeenCalledWith({
      where: { id: 'step-1' },
      data: { parentStepId: 'step-2' },
    });
  });
});
