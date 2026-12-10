# Backend and PostgreSQL Foundation

## Approved direction

Run the existing NestJS backend locally and PostgreSQL in Docker Compose. Use Drizzle ORM with node-postgres (`pg`). The user approved this direction on 2026-10-22. This phase establishes configuration, database access, migrations, and health checks before domain features.

## Scope and architecture

- Keep the frontend unchanged and retain the independent backend npm project.
- Preserve the existing `GET /` response.
- Add `backend/compose.yaml` with a PostgreSQL service, an explicit PostgreSQL 17 image tag, a named data volume mounted at `/var/lib/postgresql/data`, and a `pg_isready` health check.
- Bind PostgreSQL to `127.0.0.1:5432` by default, with a configurable host port. Use a Compose project name specific to AuraDesk to avoid unrelated containers and volumes.
- Continue using Node.js 20.14.0 for this phase. Verify dependency engine requirements before installation and record resolved versions in the backend lockfile; do not silently upgrade the runtime or install prerelease packages.

## Environment configuration

Use `backend/.env` as the local configuration source for the API, Drizzle CLI, and Compose. Commit `backend/.env.example` with development-only example values and instructions; keep `.env` ignored. Shell environment values take precedence for the API and migration tools.

Configuration includes `PORT` (default 3000), `DATABASE_URL`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, and `POSTGRES_PORT` (default 5432). Validate that API ports are integers from 1 through 65535 and that `DATABASE_URL` is a nonempty PostgreSQL URL. Fail startup with actionable configuration errors without printing credentials. Document keeping the URL and Compose credentials/port synchronized and URL-encoding special characters in credentials.

## Database module

Add a NestJS database module under `backend/src/database/`. Own exactly one `pg.Pool` and expose a typed Drizzle client for later feature modules. Set finite connection/query timeouts and a pool limit. Handle idle pool errors without exposing credentials. Enable Nest shutdown hooks and close the pool when the application shuts down.

Validate configuration during startup; database availability is checked by readiness rather than preventing the process from starting. This lets liveness remain available during a database outage and lets readiness recover when PostgreSQL returns.

## Health contract

- `GET /health`: HTTP 200 and `{ "status": "ok" }`, independent of the database.
- `GET /health/ready`: execute `SELECT 1` through the shared Drizzle client; return HTTP 200 and `{ "status": "ok", "database": "up" }` when successful.
- On database failure or timeout, readiness returns HTTP 503 and a generic database-unavailable response. Never return connection strings or driver error details.

## Schema and migrations

Create `backend/drizzle.config.ts`, `backend/src/database/schema.ts`, and `backend/drizzle/` for versioned migration output. Provide `db:generate`, `db:migrate`, and `db:studio` npm scripts. Load the same environment configuration for Drizzle CLI use and fail clearly when the database URL is missing.

No salon, appointment, user, or artificial demonstration tables are introduced. The initial schema is empty. Verify the migration command against the empty database; generate and apply the first domain migration when an actual domain table is approved. Do not claim a domain migration was executed in this phase. Migration execution is an explicit command, separate from normal API startup, and does not use automatic schema synchronization.

Provide `db:up`, `db:down`, and `db:logs` npm scripts wrapping Compose. Normal shutdown retains database data; destructive volume deletion is not part of the setup or verification.

## Verification and documentation

Add meaningful tests for invalid/missing configuration, liveness, readiness success, readiness failure without credential leakage, and application shutdown. Keep database-free tests deterministic using dependency injection; verify the actual Drizzle/PostgreSQL connection separately against Docker.

Run backend unit tests, end-to-end tests, lint, and build. Validate Compose configuration, start PostgreSQL, wait for its health check, run the migration command, start NestJS, and request both health endpoints. Verify readiness returns 503 when the database is unavailable and recovers after it returns, while liveness stays 200. Preserve existing data throughout verification.

Update the root and backend READMEs with Windows PowerShell commands, environment setup, startup/shutdown, migration workflow, health checks, and troubleshooting for Docker availability, port conflicts, and changed credentials with an existing volume. Report any verification blocked by machine permissions or external access explicitly.

## Deferred work

Frontend API integration, authentication, business tables, scheduling, voice integration, full API Dockerization, and deployment remain later phases.
