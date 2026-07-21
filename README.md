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
`quest-postgres-data` volume.

When Prisma and `prisma/schema.prisma` are added, the API container runs
`prisma migrate deploy` and `prisma db seed` before starting Nest. Until then,
it logs that migrations and seed are skipped so the health endpoint remains
usable during the initial API setup.

## Verification

```bash
npm run test
npm run test:e2e
npm run lint
npm run build
```

`GET /health` responds with `{ "status": "ok" }`.
