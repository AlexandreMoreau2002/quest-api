import type { Step } from '@prisma/client';

export type StepTree = Step & { childSteps: StepTree[] };

export function buildStepForest(steps: Step[]): StepTree[] {
  const byParentId = new Map<string | null, StepTree[]>();

  for (const step of steps) {
    const treeStep: StepTree = { ...step, childSteps: [] };
    const siblings = byParentId.get(step.parentStepId) ?? [];
    siblings.push(treeStep);
    byParentId.set(step.parentStepId, siblings);
  }

  for (const siblings of byParentId.values()) {
    siblings.sort(
      (left, right) => left.order - right.order || left.createdAt.getTime() - right.createdAt.getTime(),
    );
  }

  for (const [parentStepId, children] of byParentId) {
    if (parentStepId === null) {
      continue;
    }
    const parent = steps.find((step) => step.id === parentStepId);
    if (parent !== undefined) {
      const parentTree = byParentId.get(parent.parentStepId)?.find((step) => step.id === parent.id);
      if (parentTree !== undefined) {
        parentTree.childSteps = children;
      }
    }
  }

  return byParentId.get(null) ?? [];
}
