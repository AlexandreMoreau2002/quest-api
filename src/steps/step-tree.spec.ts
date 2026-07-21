import type { Step } from '@prisma/client';
import { buildStepForest } from './step-tree';

function step(id: string, parentStepId: string | null, order: number): Step {
  return {
    id,
    parentStepId,
    order,
    questId: 'd9548d62-793d-4c0a-838c-ef55b34f1df0',
    title: id,
    progressPercent: 0,
    status: 'locked',
    createdAt: new Date(`2026-01-01T00:00:0${order}.000Z`),
    updatedAt: new Date(),
  };
}

test('builds an ordered hierarchy from flat Quest steps', () => {
  const forest = buildStepForest([
    step('child', 'root', 0),
    step('second-root', null, 1),
    step('grandchild', 'child', 0),
    step('root', null, 0),
  ]);

  expect(forest.map(({ id }) => id)).toEqual(['root', 'second-root']);
  expect(forest[0].childSteps.map(({ id }) => id)).toEqual(['child']);
  expect(forest[0].childSteps[0].childSteps.map(({ id }) => id)).toEqual(['grandchild']);
});
