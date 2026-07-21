import { PrismaClient } from '@prisma/client';
import { Test } from '@nestjs/testing';
import { PrismaModule } from './prisma.module';
import { PrismaService } from './prisma.service';

describe('PrismaService', () => {
  it('is available from PrismaModule as a PrismaClient', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PrismaModule],
    }).compile();

    const prisma = moduleRef.get(PrismaService);

    expect(Object.getPrototypeOf(PrismaService.prototype)).toBe(PrismaClient.prototype);
    expect(prisma).toBeDefined();

    await moduleRef.close();
  });
});
