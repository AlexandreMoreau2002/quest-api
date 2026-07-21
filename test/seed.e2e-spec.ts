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
    expect(rootSteps.map(({ childSteps }) => childSteps.map(({ title }) => title))).toEqual([
      ['Clarifier mes offres', 'Signer 3 clients récurrents', 'Atteindre 5 000 € / mois'],
      [
        'Lancer l’application',
        'Obtenir mes premiers utilisateurs',
        'Obtenir mes premiers utilisateurs premium',
        'Atteindre 1 000 € MRR',
        'Scale Cloudbreak',
      ],
      [
        'Acheter un lecteur OBD',
        'Acheter le matériel de carrosserie',
        'Épargner 3 000 € pour le premier achat',
        'Acheter le premier véhicule',
        'Réaliser la première revente',
      ],
    ]);

    const resale = rootSteps[2].childSteps;
    expect(resale.map(({ status }) => status)).toEqual([
      'active',
      'active',
      'locked',
      'locked',
      'locked',
    ]);
    expect(
      withPrisma(
        "const { PrismaClient } = require('@prisma/client'); const prisma = new PrismaClient(); prisma.space.findUnique({ where: { id: process.argv[1] } }).then((space) => console.log(Boolean(space))).finally(() => prisma.$disconnect());",
        userSpaceId,
      ),
    ).toBe('true');
  });
});
