import { mkdtempSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const entrypoint = join(__dirname, '..', 'docker-entrypoint.sh');

describe('Docker entrypoint', () => {
  let fixtureDir: string;

  beforeEach(() => {
    fixtureDir = mkdtempSync(join(tmpdir(), 'quest-api-entrypoint-'));
  });

  afterEach(() => {
    rmSync(fixtureDir, { force: true, recursive: true });
  });

  function runEntrypoint() {
    return spawnSync('sh', [entrypoint, 'sh', '-c', 'echo application-started'], {
      cwd: fixtureDir,
      encoding: 'utf8',
    });
  }

  function addPrismaCli(script: string) {
    const binDir = join(fixtureDir, 'node_modules', '.bin');
    mkdirSync(binDir, { recursive: true });
    writeFileSync(join(binDir, 'prisma'), script, { mode: 0o755 });
  }

  function addSchema() {
    const prismaDir = join(fixtureDir, 'prisma');
    mkdirSync(prismaDir, { recursive: true });
    writeFileSync(join(prismaDir, 'schema.prisma'), 'generator client { provider = "prisma-client-js" }');
  }

  function addSeed() {
    const prismaDir = join(fixtureDir, 'prisma');
    mkdirSync(prismaDir, { recursive: true });
    writeFileSync(join(prismaDir, 'seed.ts'), '');
  }

  it('is executable as the Docker entrypoint', () => {
    expect(statSync(entrypoint).mode & 0o111).not.toBe(0);
  });

  it('skips Prisma explicitly before it is configured', () => {
    const result = runEntrypoint();

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Prisma is not configured; skipping migrations and seed.');
    expect(result.stdout).toContain('application-started');
  });

  it('does not start the application when migration fails', () => {
    addSchema();
    addPrismaCli('#!/bin/sh\necho "prisma $*"\nexit 42\n');

    const result = runEntrypoint();

    expect(result.status).toBe(42);
    expect(result.stdout).toContain('prisma migrate deploy');
    expect(result.stdout).not.toContain('application-started');
  });

  it('skips the seed until a seed script is configured', () => {
    addSchema();
    addPrismaCli(
      '#!/bin/sh\necho "prisma $*"\nif [ "$1 $2" = "db seed" ]; then exit 43; fi\n',
    );

    const result = runEntrypoint();

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('prisma migrate deploy');
    expect(result.stdout).toContain('Prisma seed is not configured; skipping seed.');
    expect(result.stdout).toContain('application-started');
  });

  it('does not start the application when seeding fails', () => {
    addSchema();
    addSeed();
    addPrismaCli(
      '#!/bin/sh\necho "prisma $*"\nif [ "$1 $2" = "db seed" ]; then exit 43; fi\n',
    );

    const result = runEntrypoint();

    expect(result.status).toBe(43);
    expect(result.stdout).toContain('prisma migrate deploy');
    expect(result.stdout).toContain('prisma db seed');
    expect(result.stdout).not.toContain('application-started');
  });

  it('fails when Prisma is only partially configured', () => {
    addSchema();

    const result = runEntrypoint();

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Prisma configuration is incomplete');
    expect(result.stdout).not.toContain('application-started');
  });
});
