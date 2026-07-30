import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Nodes & Edges (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let spaceId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = moduleRef.get(PrismaService);

    const space = await prisma.space.upsert({
      where: { name: 'e2e-nodes-edges' },
      update: {},
      create: { name: 'e2e-nodes-edges' },
    });
    spaceId = space.id;
  });

  afterAll(async () => {
    await prisma.node.deleteMany({ where: { spaceId } });
    await prisma.space.delete({ where: { id: spaceId } });
    await app.close();
  });

  it('creates two nodes, links them, and computes progress', async () => {
    const objectif = await request(app.getHttpServer())
      .post(`/spaces/${spaceId}/nodes`)
      .send({ type: 'OBJECTIF', title: 'Objectif e2e' })
      .expect(201);

    const etape = await request(app.getHttpServer())
      .post(`/spaces/${spaceId}/nodes`)
      .send({ type: 'ETAPE', title: 'Étape e2e' })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/spaces/${spaceId}/edges`)
      .send({ sourceNodeId: etape.body.id, targetNodeId: objectif.body.id })
      .expect(201);

    let progress = await request(app.getHttpServer())
      .get(`/nodes/${objectif.body.id}/progress`)
      .expect(200);
    expect(progress.body).toEqual({ nodeId: objectif.body.id, totalAncestors: 1, completedAncestors: 0, percent: 0 });

    await request(app.getHttpServer())
      .patch(`/nodes/${etape.body.id}`)
      .send({ status: 'completed' })
      .expect(200);

    progress = await request(app.getHttpServer())
      .get(`/nodes/${objectif.body.id}/progress`)
      .expect(200);
    expect(progress.body).toEqual({ nodeId: objectif.body.id, totalAncestors: 1, completedAncestors: 1, percent: 100 });

    await request(app.getHttpServer()).post(`/nodes/${objectif.body.id}/validate`).expect(201);

    const graph = await request(app.getHttpServer()).get(`/spaces/${spaceId}/graph`).expect(200);
    const validated = graph.body.nodes.find((node: { id: string }) => node.id === objectif.body.id);
    expect(validated.status).toBe('completed');
    expect(validated.validatedAt).not.toBeNull();
  });

  it('deleting a node only removes its edges, not its former neighbors', async () => {
    const a = await request(app.getHttpServer()).post(`/spaces/${spaceId}/nodes`).send({ type: 'ETAPE', title: 'A' }).expect(201);
    const b = await request(app.getHttpServer()).post(`/spaces/${spaceId}/nodes`).send({ type: 'ETAPE', title: 'B' }).expect(201);
    await request(app.getHttpServer()).post(`/spaces/${spaceId}/edges`).send({ sourceNodeId: a.body.id, targetNodeId: b.body.id }).expect(201);

    await request(app.getHttpServer()).delete(`/nodes/${a.body.id}`).expect(204);

    const remaining = await request(app.getHttpServer()).get(`/spaces/${spaceId}/nodes`).expect(200);
    expect(remaining.body.map((node: { id: string }) => node.id)).toContain(b.body.id);
    const edges = await request(app.getHttpServer()).get(`/spaces/${spaceId}/edges`).expect(200);
    expect(edges.body.some((edge: { sourceNodeId: string }) => edge.sourceNodeId === a.body.id)).toBe(false);
  });
});
