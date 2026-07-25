import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const apiDirectory = __dirname + '/..';

function runApiCommand(command: string, args: string[]) {
  const result = spawnSync('docker', ['compose', 'exec', '-T', 'api', command, ...args], {
    cwd: apiDirectory,
    encoding: 'utf8',
  });

  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || `docker compose exec failed with ${result.status}`);
  }

  return result.stdout.trim();
}

function withPrisma(script: string, ...args: string[]) {
  return runApiCommand('node', ['-e', script, ...args]);
}

describe('objective tree seed', () => {
  let userSpaceId: string;

  beforeAll(() => {
    userSpaceId = withPrisma(
      "const { PrismaClient } = require('@prisma/client'); const prisma = new PrismaClient(); prisma.space.create({ data: { name: process.argv[1] } }).then((space) => console.log(space.id)).finally(() => prisma.$disconnect());",
      `User-created space ${randomUUID()}`,
    );
  });

  afterAll(() => {
    withPrisma(
      "const { PrismaClient } = require('@prisma/client'); const prisma = new PrismaClient(); prisma.space.delete({ where: { id: process.argv[1] } }).finally(() => prisma.$disconnect());",
      userSpaceId,
    );
  });

  it('enforces the parent-scoped seed identities', () => {
    const result = withPrisma(
      "const { PrismaClient } = require('@prisma/client'); const { randomUUID } = require('node:crypto'); const prisma = new PrismaClient(); const name = `Constraint test ${randomUUID()}`; const duplicateCode = async (operation) => { try { await operation(); return 'created'; } catch (error) { return error.code; } }; (async () => { const space = await prisma.space.create({ data: { name } }); const spaceDuplicate = await duplicateCode(() => prisma.space.create({ data: { name } })); const quest = await prisma.quest.create({ data: { spaceId: space.id, title: 'Quest' } }); const questDuplicate = await duplicateCode(() => prisma.quest.create({ data: { spaceId: space.id, title: 'Quest' } })); const root = await prisma.step.create({ data: { questId: quest.id, title: 'Root' } }); const rootDuplicate = await duplicateCode(() => prisma.step.create({ data: { questId: quest.id, title: 'Root' } })); await prisma.step.create({ data: { questId: quest.id, parentStepId: root.id, title: 'Child' } }); const childDuplicate = await duplicateCode(() => prisma.step.create({ data: { questId: quest.id, parentStepId: root.id, title: 'Child' } })); console.log(JSON.stringify([spaceDuplicate, questDuplicate, rootDuplicate, childDuplicate])); await prisma.space.deleteMany({ where: { name } }); })().finally(() => prisma.$disconnect());",
    );

    expect(JSON.parse(result)).toEqual(['P2002', 'P2002', 'P2002', 'P2002']);
  });

  it('is idempotent and creates the complete initial objective tree', () => {
    runApiCommand('npm', ['run', 'db:seed']);
    runApiCommand('npm', ['run', 'db:seed']);

    const spaces = JSON.parse(
      withPrisma(
        "const { PrismaClient } = require('@prisma/client'); const prisma = new PrismaClient(); prisma.space.findMany({ where: { name: 'Revenus' }, include: { quests: { where: { title: 'Gagner beaucoup d’argent' }, include: { steps: { include: { childSteps: { orderBy: { order: 'asc' } } }, where: { parentStepId: null }, orderBy: { order: 'asc' } } } } } }).then((spaces) => console.log(JSON.stringify(spaces))).finally(() => prisma.$disconnect());",
      ),
    ) as Array<{
      id: string;
      quests: Array<{
        status: string;
        steps: Array<{
          title: string;
          status: string;
          childSteps: Array<{ title: string; status: string }>;
        }>;
      }>;
    }>;
    expect(spaces).toHaveLength(1);

    const revenus = spaces[0];
    const quests = revenus.quests;
    expect(quests).toHaveLength(1);
    expect(quests[0].status).toBe('active');

    const rootSteps = quests[0].steps;

    expect(rootSteps.map(({ title }) => title)).toEqual([
      'Développer mon activité freelance',
      'Lancer Cloudbreak',
      'Démarrer l’achat-revente de voitures',
    ]);
    expect(rootSteps.map(({ status }) => status)).toEqual([
      'active',
      'locked',
      'locked',
    ]);
    expect(
      rootSteps.map(({ childSteps }) =>
        childSteps.map(({ title, status }) => ({ title, status })),
      ),
    ).toEqual([
      [
        { title: 'Clarifier mes offres', status: 'locked' },
        { title: 'Signer 3 clients récurrents', status: 'locked' },
        { title: 'Atteindre 5 000 € / mois', status: 'locked' },
      ],
      [
        { title: 'Lancer l’application', status: 'locked' },
        { title: 'Obtenir mes premiers utilisateurs', status: 'locked' },
        { title: 'Obtenir mes premiers utilisateurs premium', status: 'locked' },
        { title: 'Atteindre 1 000 € MRR', status: 'locked' },
        { title: 'Scale Cloudbreak', status: 'locked' },
      ],
      [
        { title: 'Acheter un lecteur OBD', status: 'active' },
        { title: 'Acheter le matériel de carrosserie', status: 'active' },
        { title: 'Épargner 3 000 € pour le premier achat', status: 'locked' },
        { title: 'Acheter le premier véhicule', status: 'locked' },
        { title: 'Réaliser la première revente', status: 'locked' },
      ],
    ]);
    expect(
      withPrisma(
        "const { PrismaClient } = require('@prisma/client'); const prisma = new PrismaClient(); prisma.space.findUnique({ where: { id: process.argv[1] } }).then((space) => console.log(Boolean(space))).finally(() => prisma.$disconnect());",
        userSpaceId,
      ),
    ).toBe('true');
  });
});
