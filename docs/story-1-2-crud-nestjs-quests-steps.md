# Story 1.2 — CRUD NestJS objectifs et étapes

## Endpoints

All request payloads are validated by NestJS. Invalid UUIDs and bodies return
`400`; missing resources return `404`; duplicate titles or a parent Step from a
different Quest return `409`.

| Method | Route | Body | Result |
| --- | --- | --- | --- |
| `GET` | `/spaces` | — | Available Spaces |
| `GET` | `/spaces/:spaceId/map` | — | Space, Quests, and hierarchical root `steps` |
| `POST` | `/spaces/:spaceId/quests` | `{ title, description?, steps: string[] }` | Created Quest with root steps |
| `GET` | `/quests/:questId` | — | Quest with hierarchical steps |
| `PATCH` | `/quests/:questId` | `{ title?, description? }` | Updated Quest |
| `DELETE` | `/quests/:questId` | — | `204 No Content` |
| `POST` | `/quests/:questId/steps` | `{ title, parentStepId?, order? }` | Created Step |
| `PATCH` | `/steps/:stepId` | `{ title?, status?, progressPercent?, order? }` | Updated Step |
| `DELETE` | `/steps/:stepId` | — | `204 No Content` |

`steps` always contains only the root Steps. Each Step contains a recursively
nested `childSteps` array, ordered by `order` then creation time. Deleting a
Step first collects its full descendant branch and deletes that set inside one
Prisma transaction.

## Local verification

Start the Docker environment before the database-backed CRUD test:

```bash
docker compose up --build -d
npm run test:e2e -- test/quests-steps.e2e-spec.ts
```

The test uses the seeded `Revenus` Space and removes its temporary Quest after
each run.
