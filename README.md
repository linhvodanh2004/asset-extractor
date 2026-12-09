# Asset Extractor

Local-first Web Asset Extractor baseline. It accepts a public URL or HTML source, discovers static assets with Cheerio, normalizes and deduplicates URLs, classifies asset types, and returns a stable JSON contract.

## Stack

- React + Vite + TypeScript frontend styled with Tailwind CSS 4
- Express + TypeScript API
- Framework-agnostic `extraction-core` package
- Cheerio, native Fetch, Zod, Pino, Vitest, Supertest
- npm workspaces and Docker Compose

## Run locally

Requirements: Node.js 24+, npm 10+. The API does not use a database or external service.

```bash
npm install
npm run build
npm run test
npm run dev:api
# in a second terminal
npm run dev:web
```

Open the Vite URL printed by the frontend. The API listens on `http://localhost:3000` by default.

## Docker

```bash
docker compose up --build
```

Open `http://localhost:8080`.

The frontend calls `/api/` on its own origin by default. Vite forwards those requests to the local API in development. In Compose, Nginx forwards them to the API container. Set `VITE_API_URL` at build time for a separate API origin. For the AWS milestones and EC2 lab checklist, see the [V1.1 deployment guide](docs/v1.1-cloud.md).

## API

`GET /api/v1/health` returns service status.

`POST /api/v1/extract` accepts either:

```json
{ "inputType": "URL", "url": "https://example.com" }
```

or:

```json
{ "inputType": "HTML", "html": "<img src=\"/hero.png\">", "baseUrl": "https://example.com" }
```

Open [Swagger UI](http://localhost:3000/api/docs/) to try both request modes. The [API reference](docs/api.md) covers the response, errors, limits and CORS settings. Set `CORS_ORIGIN` in the API environment to allow additional browser origins.

## Architecture

The [V2.0 serverless lab](docs/v2-serverless.md) packages the existing API for Lambda and provides a separate IAM-protected API Gateway endpoint for migration testing.

`packages/extraction-core` has no Express dependency and can be called by a future Lambda handler or worker. `apps/api` is an adapter around the engine: it validates input, safely fetches remote HTML, and maps the result into the public response contract. The frontend only talks to the API and owns search, filters, copy, export, and preview state.

## Scope

V1 intentionally extracts static HTML, inline scripts, embedded JSON, and CSS URLs. Playwright/network monitoring, asynchronous jobs, and history are reserved for V2+.
