import { PrismaClient } from '@prisma/client';
import { seedDatabase } from '../prisma/seed';

describe('seedDatabase', () => {
  const prisma = new PrismaClient();

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('is idempotent and produces the expected unified graph', async () => {
    await seedDatabase(prisma);
    await seedDatabase(prisma);

    const space = await prisma.space.findUniqueOrThrow({ where: { name: 'Revenus' } });
    const nodes = await prisma.node.findMany({ where: { spaceId: space.id } });
    const edges = await prisma.edge.findMany({ where: { sourceNode: { spaceId: space.id } } });

    expect(nodes).toHaveLength(12);
    expect(edges).toHaveLength(12);

    const sharedStep = nodes.find((node) => node.title === "Épargner 3 000 € de trésorerie");
    expect(sharedStep).toBeDefined();
    const sharedStepEdges = edges.filter((edge) => edge.sourceNodeId === sharedStep!.id);
    expect(sharedStepEdges).toHaveLength(2);
  });
});
