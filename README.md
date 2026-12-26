# Cookette

Android-first mobile app (Expo / React Native) where home cooks keep private recipes, publish them to a
community feed, search and save other people's recipes, and import recipe links shared from TikTok or
Instagram through the phone's Share sheet. Backend: Node.js 24, Express 5, TypeScript, MongoDB 8.

## Overview

| Folder      | What                                                         |
| ----------- | ------------------------------------------------------------ |
| `backend/`  | REST API under `/api/v1` (routes -> services -> repositories) |
| `mobile/`   | Expo app                                                      |
| `scripts/`  | Repo-wide checks (`check-contracts.mjs`)                      |
| `docs/`     | Architecture, design patterns, API docs                       |

Architecture, contracts and ownership: `docs/architecture/00_COOKETTE_SHARED_ARCHITECTURE.md`.

## Prerequisites

- Node.js 24 LTS and npm
- Git
- Docker Desktop (WSL 2 on Windows) for the full local stack
- An Android phone with the Cookette development build (see Mobile dev)

## Run with Docker

_To be written by Sarah (Docker Compose, seed data)._

## Backend dev

```powershell
cd backend
npm ci
copy .env.example .env   # once available from the Docker ticket; otherwise create backend/.env by hand
npm run dev              # http://localhost:4000/api/v1/health
```

Minimum `backend/.env` for now:

```
MONGODB_URI=mongodb://localhost:27017/cookette
JWT_SECRET=any-random-string-of-at-least-32-characters
```

Scripts: `dev`, `build`, `start`, `lint`, `format`, `typecheck`, `test`, `test:unit`, `test:int`.
All endpoints return `501 NOT_IMPLEMENTED` until their ticket is merged, except `GET /api/v1/health`.

## Mobile dev

_To be written by Raya (Expo dev build, `EXPO_PUBLIC_API_URL`)._

## Tests

```powershell
cd backend
npm run lint
npm run typecheck
npm run test:unit   # no database, in-memory repositories
npm run test:int    # supertest + mongodb-memory-server (downloads a MongoDB binary on first run)
npm run build
```

From the repository root: `node scripts/check-contracts.mjs` (backend and mobile API types must match).

Notes on the test setup:

- Always run tests through the npm scripts. They start Jest with `node --experimental-vm-modules`, which the MongoDB
  driver needs inside Jest (otherwise it connects with empty client metadata and the server rejects it).
- `mongodb-memory-server` downloads a MongoDB binary (~780 MB on Windows) on the first integration run. If that
  download keeps stalling, download the zip with `curl -C -`, extract `mongod.exe`, and run the tests with
  `MONGOMS_SYSTEM_BINARY=<path to mongod.exe>`.

## Deployment

_To be written in the deployment ticket (Render + MongoDB Atlas, deployed by GitHub Actions after CI)._

## API docs

_Swagger UI at `/api/docs` once the API documentation ticket is merged._
