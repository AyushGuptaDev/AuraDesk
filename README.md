# AuraDesk

AuraDesk is a learning and portfolio project for a voice-first salon and wellness appointment concierge. This repository begins with two independent TypeScript applications and will grow incrementally from the approved design documents in `docs/`.

## Repository structure

- `backend/` — NestJS API
- `frontend/` — React application built with Vite
- `docs/` — system-design specifications and implementation plans

The frontend and backend are separate npm projects. Each has its own `package.json` and `package-lock.json`; the repository does not use npm workspaces.

## Prerequisites

- Node.js 20.14.0
- npm 10.7.0 or another npm version compatible with Node.js 20.14.0

The scaffold pins Nest CLI 11.0.24 and Create Vite 6.5.0 because current generator releases require a newer Node.js version.

## Backend

```powershell
cd backend
npm install
npm run start:dev
```

The generated API is available at `http://localhost:3000`.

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

