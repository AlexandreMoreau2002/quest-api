import { NodeStatus, NodeType, Prisma, PrismaClient, Space } from '@prisma/client';

type SeedClient = Prisma.TransactionClient;

type SeedNode = {
  key: string;
  type: NodeType;
  title: string;
  status: NodeStatus;
  feedsInto: string[];
};

const graph: SeedNode[] = [
  { key: 'main', type: NodeType.OBJECTIF, title: "Gagner beaucoup d'argent", status: NodeStatus.active, feedsInto: [] },
  { key: 'freelance', type: NodeType.OBJECTIF, title: "Développer mon activité freelance", status: NodeStatus.active, feedsInto: ['main'] },
  { key: 'cloudbreak', type: NodeType.OBJECTIF, title: "Lancer Cloudbreak", status: NodeStatus.active, feedsInto: ['main'] },
  { key: 'achat-revente', type: NodeType.OBJECTIF, title: "Démarrer l'achat-revente de voitures", status: NodeStatus.active, feedsInto: ['main'] },

  { key: 'clarifier-offres', type: NodeType.ETAPE, title: "Clarifier mes offres", status: NodeStatus.completed, feedsInto: ['freelance'] },
  { key: 'signer-clients', type: NodeType.ETAPE, title: "Signer 3 clients récurrents", status: NodeStatus.active, feedsInto: ['freelance'] },
  { key: 'atteindre-5000', type: NodeType.ETAPE, title: "Atteindre 5 000 € / mois", status: NodeStatus.active, feedsInto: ['freelance'] },

  { key: 'lancer-app', type: NodeType.ETAPE, title: "Lancer l'application", status: NodeStatus.active, feedsInto: ['cloudbreak'] },
  { key: 'premiers-users', type: NodeType.ETAPE, title: "Obtenir mes premiers utilisateurs", status: NodeStatus.active, feedsInto: ['cloudbreak'] },

  {
    key: 'epargne-3000',
    type: NodeType.ETAPE,
    title: "Épargner 3 000 € de trésorerie",
    status: NodeStatus.active,
    feedsInto: ['cloudbreak', 'achat-revente'],
  },
  { key: 'obd', type: NodeType.ETAPE, title: "Acheter un lecteur OBD", status: NodeStatus.completed, feedsInto: ['achat-revente'] },
  { key: 'premier-vehicule', type: NodeType.ETAPE, title: "Acheter le premier véhicule", status: NodeStatus.active, feedsInto: ['achat-revente'] },
];

async function findOrCreateSpace(client: SeedClient): Promise<Space> {
  return client.space.upsert({
    where: { name: 'Revenus' },
    update: {},
    create: { name: 'Revenus' },
  });
}

async function findOrCreateNode(client: SeedClient, spaceId: string, seedNode: SeedNode, index: number) {
  return client.node.upsert({
    where: { spaceId_title: { spaceId, title: seedNode.title } },
    update: { type: seedNode.type, status: seedNode.status },
    create: {
      spaceId,
      type: seedNode.type,
      title: seedNode.title,
      status: seedNode.status,
      positionX: (index % 4) * 320,
      positionY: Math.floor(index / 4) * 220,
    },
  });
}

export async function seedDatabase(prisma: PrismaClient) {
  await prisma.$transaction(async (transaction) => {
    await transaction.$executeRaw(
      Prisma.sql`SELECT pg_advisory_xact_lock(hashtextextended('quest:initial-objective-seed', 0));`,
    );
    const space = await findOrCreateSpace(transaction);

    const idByKey = new Map<string, string>();
    for (const [index, seedNode] of graph.entries()) {
      const created = await findOrCreateNode(transaction, space.id, seedNode, index);
      idByKey.set(seedNode.key, created.id);
    }

    for (const seedNode of graph) {
      const sourceNodeId = idByKey.get(seedNode.key)!;
      for (const targetKey of seedNode.feedsInto) {
        const targetNodeId = idByKey.get(targetKey)!;
        await transaction.edge.upsert({
          where: { sourceNodeId_targetNodeId: { sourceNodeId, targetNodeId } },
          update: {},
          create: { sourceNodeId, targetNodeId },
        });
      }
    }
  });
}

async function main() {
  const prisma = new PrismaClient();

  try {
    await seedDatabase(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  void main();
}
