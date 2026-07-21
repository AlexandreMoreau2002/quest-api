import { randomUUID } from 'node:crypto';

describe('Quest and Step CRUD', () => {
  const baseUrl = process.env.API_BASE_URL ?? 'http://127.0.0.1:3001';
  let spaceId: string;
  let createdQuestId: string | undefined;

  async function request(path: string, init?: RequestInit): Promise<Response> {
    return fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        'content-type': 'application/json',
        ...init?.headers,
      },
    });
  }

  beforeAll(async () => {
    const spacesResponse = await request('/spaces');
    if (!spacesResponse.ok) {
      throw new Error(`The Docker API did not return its Spaces list (${spacesResponse.status}).`);
    }
    const spaces = (await spacesResponse.json()) as Array<{ id: string; name: string }>;
    const revenus = spaces.find((space) => space.name === 'Revenus');
    if (revenus === undefined) {
      throw new Error('The seeded Revenus space is required for CRUD e2e coverage.');
    }
    spaceId = revenus.id;
  });

  afterAll(async () => {
    if (createdQuestId !== undefined) {
      await request(`/quests/${createdQuestId}`, { method: 'DELETE' });
    }
  });

  it('creates, reads, updates and deletes a quest and recursively deletes a step branch', async () => {
    const spaces = await request('/spaces');
    expect(spaces.status).toBe(200);
    await expect(spaces.json()).resolves.toEqual(
      expect.arrayContaining([expect.objectContaining({ id: spaceId })]),
    );

    const invalidQuest = await request(`/spaces/${spaceId}/quests`, {
      method: 'POST',
      body: JSON.stringify({ title: '', steps: [] }),
    });
    expect(invalidQuest.status).toBe(400);

    const createdQuestResponse = await request(`/spaces/${spaceId}/quests`, {
      method: 'POST',
      body: JSON.stringify({
        title: `Launch test quest ${randomUUID()}`,
        description: 'Initial description',
        steps: ['Plan', 'Build'],
      }),
    });
    expect(createdQuestResponse.status).toBe(201);
    const createdQuest = (await createdQuestResponse.json()) as {
      id: string;
      title: string;
      description: string;
      steps: Array<{ id: string; title: string; childSteps: unknown[] }>;
    };
    expect(createdQuest).toMatchObject({
      description: 'Initial description',
    });
    createdQuestId = createdQuest.id;
    expect(createdQuest.steps.map((step) => step.title)).toEqual(['Plan', 'Build']);

    const planStep = createdQuest.steps[0];
    const childResponse = await request(`/quests/${createdQuest.id}/steps`, {
      method: 'POST',
      body: JSON.stringify({ title: 'Nested child', parentStepId: planStep.id, order: 0 }),
    });
    expect(childResponse.status).toBe(201);
    const child = (await childResponse.json()) as { id: string };

    const grandchildResponse = await request(`/quests/${createdQuest.id}/steps`, {
      method: 'POST',
      body: JSON.stringify({ title: 'Nested grandchild', parentStepId: child.id, order: 0 }),
    });
    expect(grandchildResponse.status).toBe(201);
    const grandchild = (await grandchildResponse.json()) as { id: string };

    const patchedQuestResponse = await request(`/quests/${createdQuest.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ title: `Renamed test quest ${randomUUID()}`, description: 'Updated description' }),
    });
    expect(patchedQuestResponse.status).toBe(200);
    await expect(patchedQuestResponse.json()).resolves.toMatchObject({
      id: createdQuest.id,
      description: 'Updated description',
    });

    const patchedStepResponse = await request(`/steps/${planStep.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ title: 'Plan updated', status: 'active', progressPercent: 50 }),
    });
    expect(patchedStepResponse.status).toBe(200);
    await expect(patchedStepResponse.json()).resolves.toMatchObject({
      id: planStep.id,
      title: 'Plan updated',
      status: 'active',
      progressPercent: 50,
    });

    const questResponse = await request(`/quests/${createdQuest.id}`);
    expect(questResponse.status).toBe(200);
    await expect(questResponse.json()).resolves.toMatchObject({
      id: createdQuest.id,
      steps: expect.arrayContaining([
        expect.objectContaining({
          id: planStep.id,
          childSteps: expect.arrayContaining([
            expect.objectContaining({
              id: child.id,
              childSteps: expect.arrayContaining([expect.objectContaining({ id: grandchild.id })]),
            }),
          ]),
        }),
      ]),
    });

    const mapResponse = await request(`/spaces/${spaceId}/map`);
    expect(mapResponse.status).toBe(200);
    await expect(mapResponse.json()).resolves.toMatchObject({
      id: spaceId,
      quests: expect.arrayContaining([
        expect.objectContaining({
          id: createdQuest.id,
          steps: expect.arrayContaining([
            expect.objectContaining({
              id: planStep.id,
              childSteps: expect.arrayContaining([expect.objectContaining({ id: child.id })]),
            }),
          ]),
        }),
      ]),
    });

    const deleteBranch = await request(`/steps/${child.id}`, { method: 'DELETE' });
    expect(deleteBranch.status).toBe(204);
    const questAfterBranchDeletion = await request(`/quests/${createdQuest.id}`);
    await expect(questAfterBranchDeletion.json()).resolves.toMatchObject({
      id: createdQuest.id,
      steps: expect.arrayContaining([expect.objectContaining({ id: planStep.id, childSteps: [] })]),
    });

    const deleteQuest = await request(`/quests/${createdQuest.id}`, { method: 'DELETE' });
    expect(deleteQuest.status).toBe(204);
    createdQuestId = undefined;

    const missingQuest = await request(`/quests/${createdQuest.id}`);
    expect(missingQuest.status).toBe(404);
  });
});
