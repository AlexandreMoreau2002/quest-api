import {
  Prisma,
  PrismaClient,
  QuestStatus,
  Space,
  StepStatus,
} from '@prisma/client';

type SeedClient = Prisma.TransactionClient;

type SeedStep = {
  title: string;
  status: StepStatus;
  children: SeedStep[];
};

const objectiveTree: SeedStep[] = [
  {
    title: 'Développer mon activité freelance',
    status: StepStatus.active,
    children: [
      { title: 'Clarifier mes offres', status: StepStatus.locked, children: [] },
      { title: 'Signer 3 clients récurrents', status: StepStatus.locked, children: [] },
      { title: 'Atteindre 5 000 € / mois', status: StepStatus.locked, children: [] },
    ],
  },
  {
    title: 'Lancer Cloudbreak',
    status: StepStatus.locked,
    children: [
      { title: 'Lancer l’application', status: StepStatus.locked, children: [] },
      { title: 'Obtenir mes premiers utilisateurs', status: StepStatus.locked, children: [] },
      {
        title: 'Obtenir mes premiers utilisateurs premium',
        status: StepStatus.locked,
        children: [],
      },
      { title: 'Atteindre 1 000 € MRR', status: StepStatus.locked, children: [] },
      { title: 'Scale Cloudbreak', status: StepStatus.locked, children: [] },
    ],
  },
  {
    title: 'Démarrer l’achat-revente de voitures',
    status: StepStatus.locked,
    children: [
      { title: 'Acheter un lecteur OBD', status: StepStatus.active, children: [] },
      {
        title: 'Acheter le matériel de carrosserie',
        status: StepStatus.active,
        children: [],
      },
      {
        title: 'Épargner 3 000 € pour le premier achat',
        status: StepStatus.locked,
        children: [],
      },
      { title: 'Acheter le premier véhicule', status: StepStatus.locked, children: [] },
      { title: 'Réaliser la première revente', status: StepStatus.locked, children: [] },
    ],
  },
];

async function findOrCreateSpace(client: SeedClient): Promise<Space> {
  return client.space.upsert({
    where: { name: 'Revenus' },
    update: {},
    create: { name: 'Revenus' },
  });
}

async function findOrCreateQuest(client: SeedClient, spaceId: string) {
  return client.quest.upsert({
    where: {
      spaceId_title: { spaceId, title: 'Gagner beaucoup d’argent' },
    },
    update: { status: QuestStatus.active },
    create: {
      spaceId,
      title: 'Gagner beaucoup d’argent',
      status: QuestStatus.active,
    },
  });
}

async function findOrCreateStep(
  client: SeedClient,
  questId: string,
  parentStepId: string | null,
  step: SeedStep,
  order: number,
) {
  const data = {
    order,
    progressPercent: 0,
    status: step.status,
  };

  // Prisma's compound unique selector cannot contain a nullable field. The
  // transaction advisory lock acquired by seedDatabase serializes root-step
  // lookup/create, while the database index also rejects any root duplicate.
  if (parentStepId === null) {
    const existing = await client.step.findFirst({
      where: { questId, parentStepId: null, title: step.title },
    });

    return existing === null
      ? client.step.create({ data: { ...data, questId, parentStepId, title: step.title } })
      : client.step.update({ where: { id: existing.id }, data });
  }

  return client.step.upsert({
    where: {
      questId_parentStepId_title: { questId, parentStepId, title: step.title },
    },
    update: data,
    create: { ...data, questId, parentStepId, title: step.title },
  });
}

async function seedSteps(
  client: SeedClient,
  questId: string,
  parentStepId: string | null,
  steps: SeedStep[],
) {
  for (const [order, step] of steps.entries()) {
    const savedStep = await findOrCreateStep(client, questId, parentStepId, step, order);
    await seedSteps(client, questId, savedStep.id, step.children);
  }
}

export async function seedDatabase(prisma: PrismaClient) {
  await prisma.$transaction(async (transaction) => {
    await transaction.$executeRaw(
      Prisma.sql`SELECT pg_advisory_xact_lock(hashtextextended('quest:initial-objective-seed', 0));`,
    );
    const space = await findOrCreateSpace(transaction);
    const quest = await findOrCreateQuest(transaction, space.id);
    await seedSteps(transaction, quest.id, null, objectiveTree);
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
