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

## Verification

```bash
npm run test
npm run lint
npm run build
```

`GET /health` responds with `{ "status": "ok" }`.
