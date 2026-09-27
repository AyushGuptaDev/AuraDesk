# AuraDesk Project Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create one Git repository containing independent, runnable NestJS and React/Vite TypeScript applications.

**Architecture:** The repository root owns project documentation and shared ignore rules. `backend` and `frontend` remain independent npm projects with separate manifests and lockfiles; no workspace tooling or product features are introduced.

**Tech Stack:** Node.js 20.14.0, npm 10.7.0, Nest CLI 11.0.24, NestJS 11, Create Vite 6.5.0, Vite 6, React, TypeScript, Git

**Spec:** `docs/superpowers/specs/2026-09-27-project-foundation-design.md`

## Global Constraints

- Keep the installed Node.js version at `20.14.0`.
- Pin Nest CLI to `11.0.24` and Create Vite to `6.5.0`; do not use `@latest`.
- Use npm independently in `backend` and `frontend`; do not create an npm workspace.
- Do not add Prisma, PostgreSQL configuration, authentication, Gemini, routing, state libraries, UI frameworks, or API clients.
- Do not create secrets, credentials, or `.env` files.

## Review Focus

- Generator-created nested `.git` directories must not exist; both applications belong to the root repository.
- Root ignore rules must exclude both applications' dependencies, builds, coverage, logs, and environment files.
- The generated packages must remain compatible with Node.js 20.14.0.
- Backend and frontend must retain their generated tests and lint configuration.
- Starting and stopping either development server must not leave a background process running.

---

### Task 1: Root Repository Files

**Files:**
- Create: `.gitignore`
- Create: `README.md`
- Verify: `docs/superpowers/specs/2026-09-27-project-foundation-design.md`

**Interfaces:**
- Consumes: the approved foundation spec
- Produces: root repository conventions and startup documentation

- [ ] **Step 1: Add root ignore rules**

Create `.gitignore` entries for `node_modules/`, `dist/`, `coverage/`, logs, `.env` variants except `.env.example`, editor metadata, and operating-system metadata.

- [ ] **Step 2: Add the root README**

Document the AuraDesk purpose, `backend` and `frontend` directories, Node.js 20.14.0 and npm prerequisites, and the exact `npm install` plus development commands for each application.

- [ ] **Step 3: Verify root files**

Run: `git status --short`

Expected: only `.gitignore` and `README.md` are new or modified.

- [ ] **Step 4: Commit**

```powershell
git add .gitignore README.md
git commit -m "chore: add AuraDesk repository foundation"
```

### Task 2: NestJS Backend Scaffold

**Files:**
- Create: `backend/package.json`
- Create: `backend/package-lock.json`
- Create: `backend/src/**`
- Create: `backend/test/**`
- Create: generated NestJS configuration files under `backend/`

**Interfaces:**
- Consumes: Node.js 20.14.0, npm, root ignore rules
- Produces: a standalone NestJS API with generated unit and end-to-end tests

- [ ] **Step 1: Run the pinned Nest generator**

Run from the repository root:

```powershell
npx --yes @nestjs/cli@11.0.24 new backend --package-manager npm --skip-git --strict
```

Expected: `backend` is created, dependencies are installed, and no `backend/.git` directory exists.

- [ ] **Step 2: Run backend verification**

Run:

```powershell
npm test --prefix backend -- --runInBand
npm run test:e2e --prefix backend -- --runInBand
npm run lint --prefix backend
npm run build --prefix backend
```

Expected: every command exits successfully.

- [ ] **Step 3: Smoke-test the backend server**

Start `npm run start:dev --prefix backend` in a hidden temporary process, request `http://localhost:3000/`, assert an HTTP 200 response containing `Hello World!`, and stop the process in a `finally` block.

- [ ] **Step 4: Commit**

```powershell
git add backend
git commit -m "chore: scaffold NestJS backend"
```

### Task 3: React/Vite Frontend Scaffold

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/package-lock.json`
- Create: `frontend/src/**`
- Create: `frontend/public/**`
- Create: generated Vite, TypeScript, and ESLint configuration files under `frontend/`
- Modify: `README.md`

**Interfaces:**
- Consumes: Node.js 20.14.0, npm, root ignore rules
- Produces: a standalone React/Vite TypeScript browser application and complete startup instructions

- [ ] **Step 1: Run the pinned Vite generator and install dependencies**

Run from the repository root:

```powershell
npm create vite@6.5.0 frontend -- --template react-ts
npm install --prefix frontend
```

Expected: `frontend` is created with React and TypeScript, a package lock is present, and no `frontend/.git` directory exists.

- [ ] **Step 2: Run frontend verification**

Run:

```powershell
npm run lint --prefix frontend
npm run build --prefix frontend
```

Expected: both commands exit successfully.

- [ ] **Step 3: Smoke-test the frontend server**

Start `npm run dev --prefix frontend -- --host 127.0.0.1` in a hidden temporary process, request `http://127.0.0.1:5173/`, assert an HTTP 200 response containing the Vite entry document, and stop the process in a `finally` block.

- [ ] **Step 4: Verify repository boundaries and secrets**

Run checks confirming that neither application contains `.git`, no `.env` file exists, and `git status --short --ignored` reports generated dependencies and build output as ignored.

- [ ] **Step 5: Commit**

```powershell
git add frontend README.md
git commit -m "chore: scaffold React Vite frontend"
```

- [ ] **Step 6: Run final verification**

Repeat backend tests/build and frontend lint/build, then run `git status --short`.

Expected: all checks pass and the working tree is clean.
