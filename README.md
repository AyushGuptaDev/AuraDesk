# AuraDesk

AuraDesk is a learning and portfolio project for a voice-first salon and wellness appointment concierge. This repository begins with two independent TypeScript applications and will grow incrementally from the approved design documents in `docs/`.

Read [Application architecture and project handoff](docs/ARCHITECTURE.md) for
the current product direction, proposed folder structure, API and database
design, agent flow, implemented foundation, and unresolved decisions.

## Repository structure

- `backend/` — NestJS API
- `frontend/` — React application built with Vite
- `docs/` — system-design specifications and implementation plans

The frontend and backend are separate npm projects. Each has its own `package.json` and `package-lock.json`; the repository does not use npm workspaces.

## Prerequisites

- Node.js 20.14.0
- npm 10.7.0 or another npm version compatible with Node.js 20.14.0
- Docker Desktop running with Linux containers (for PostgreSQL)

The scaffold pins Nest CLI 11.0.24 and Create Vite 6.5.0 because current generator releases require a newer Node.js version.

## Backend

```powershell
cd backend
npm ci
# First setup only, if .env does not already exist:
Copy-Item .env.example .env
# Choose a local password and update POSTGRES_PASSWORD and DATABASE_URL in .env.
npm run db:up
npm run db:migrate
npm run start:dev
```

The API is available at `http://localhost:3000`. PostgreSQL runs in Docker;
the local backend reads `backend/.env` and connects using Drizzle ORM.
Do not overwrite an existing `.env`. The setup on this machine uses PostgreSQL
host port `15432`; the example defaults to `5432`. See
[backend setup](backend/README.md) for configuration, health checks and migrations.

```powershell
Invoke-RestMethod http://localhost:3000/health
Invoke-RestMethod http://localhost:3000/health/ready
```

## Frontend

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

The generated Vite application is available at `http://localhost:5173` by default.

## Verification

```powershell
npm test --prefix backend -- --runInBand
npm run test:e2e --prefix backend -- --runInBand
npm run lint --prefix backend
npm run build --prefix backend
npm run lint --prefix frontend
npm run build --prefix frontend
```

