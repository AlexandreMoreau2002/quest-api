# Quest API

NestJS service for Quest.

## Development

Install dependencies and start the development server:

```bash
npm install
npm run start:dev
```

The API listens on `PORT`, defaulting to `3001`. Set `WEB_ORIGIN` to the web
application's development origin to enable CORS for that origin.

## PostgreSQL with Docker Compose

Copy the local-only Compose environment, then build and start PostgreSQL and
the API:

```bash
cp .env.example .env
docker compose up --build -d
curl --fail http://localhost:3001/health
```

The API is available at `http://localhost:3001` and PostgreSQL is available to
the API at `postgres:5432`. Compose persists database data in the named
`quest-postgres-data` volume. Docker Desktop groups both services under the
`quest` Compose project.

The local `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_DB` values must
use only ASCII letters, digits, underscores, and hyphens. Compose interpolates
these values directly into `DATABASE_URL`, so reserved URL characters (such as
`@`, `:`, `/`, `?`, `#`, and `%`) are not supported in this local setup.

When both Prisma and `prisma/schema.prisma` are added, the API container runs
`prisma migrate deploy` and `prisma db seed` before starting Nest. A migration,
seed, or incomplete Prisma configuration stops container startup. Until both
pieces exist, it logs an explicit safe skip so the health endpoint remains
usable during the initial API setup.

The runtime image is multi-stage and installs only production dependencies. Add
the future `prisma` CLI and any seed runtime dependency to `dependencies` (not
`devDependencies`) so migrations and seeds remain available in the container.

## Prisma seed

The container applies migrations and runs the idempotent seed automatically at
startup. To run it again against the Compose database:

```bash
docker compose exec api npm run db:seed
```

It creates the `Revenus` space and the initial `Gagner beaucoup d’argent`
objective tree without deleting user-created records. The seed uses database
identity constraints and upserts; a transaction-scoped PostgreSQL advisory lock
also serializes root-step creation because Prisma cannot express `null` in a
compound upsert selector. See
[`docs/story-1-1-postgresql-prisma-seed-objectifs.md`](docs/story-1-1-postgresql-prisma-seed-objectifs.md)
for the complete tree, reset procedure, and Prisma Studio command.

## Verification

```bash
npm run validate
```

`npm run validate` runs the unit and e2e suites, linting, the Nest build,
Prisma schema validation, and the seed. Start Compose first: the seed e2e test
and `db:seed` both require the PostgreSQL service.

`GET /health` responds with `{ "status": "ok" }`.

## Quest CRUD API

The map client can discover Spaces with `GET /spaces`, then read a complete
objective tree with `GET /spaces/:spaceId/map`. The map response has root
`steps` per Quest and recursive `childSteps` arrays.

Create an objective with `POST /spaces/:spaceId/quests`:

```json
{
  "title": "Lancer mon produit",
  "description": "Optionnelle",
  "steps": ["Valider l’idée", "Construire le MVP"]
}
```

Quest endpoints are `GET`, `PATCH`, and `DELETE /quests/:questId`. Step
endpoints are `POST /quests/:questId/steps`, `PATCH /steps/:stepId`, and
`DELETE /steps/:stepId`. A Step deletion recursively removes its descendants
inside a database transaction. See
[`docs/story-1-2-crud-nestjs-quests-steps.md`](docs/story-1-2-crud-nestjs-quests-steps.md)
for the complete request contract and HTTP error behavior.
