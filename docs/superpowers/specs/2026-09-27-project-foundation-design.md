# AuraDesk Project Foundation Design

## Objective

Create the initial AuraDesk repository as a small, understandable foundation for the larger application. This phase establishes only source-control and the two application shells; it does not add authentication, PostgreSQL, Prisma, Gemini, scheduling, or other product features.

## Repository Structure

AuraDesk will use one Git repository with two independent Node.js projects:

```text
AuraDesk/
├── backend/       # NestJS API
├── frontend/      # React/Vite browser application
├── docs/          # Design and implementation documentation
├── .gitignore
└── README.md
```

The frontend and backend will each own their dependencies, scripts, configuration, and `package-lock.json`. The root will not be an npm workspace and will not use Nx or Turborepo.

## Backend Scaffold

The `backend` directory will be generated with the Nest CLI using npm, TypeScript, and the CLI's standard project structure. The generated application must retain its initial unit and end-to-end test setup. No database or feature modules will be added in this phase.

The development server will use Nest's default local port, `3000`, unless a later design changes it.

## Frontend Scaffold

The `frontend` directory will be generated with Vite's React and TypeScript template using npm. The scaffold will remain minimal and will not add a router, state library, UI framework, or API client in this phase.

Because the backend uses port `3000`, the Vite development server will use its normal separate development port.

## Root Files

The root `.gitignore` will cover operating-system files, editor files, environment files, logs, build output, coverage output, and `node_modules` in both projects. A safe `.env.example` can be introduced when configuration is first needed; no placeholder secrets are needed during scaffolding.

The root `README.md` will identify AuraDesk, explain the two-folder structure, list prerequisites, and document how to start each generated application.

## Verification

The foundation is complete when:

1. The root is a Git repository.
2. `npm install` has completed through the official generators in both projects.
3. The NestJS unit tests and build pass.
4. The React/Vite build and lint check pass.
5. Both development servers can start without configuration errors.
6. No secrets, database credentials, or unrelated global configuration have been created or changed.

## Deferred Work

All product behavior is deferred to later, separately reviewed phases. This includes Prisma and PostgreSQL setup, authentication, salon data, appointment scheduling, Gemini Live integration, and the final visual design.
