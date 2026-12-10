# Backend Database Connection Implementation Plan

> Execute inline in this session, following superpowers:executing-plans.

**Goal:** Connect the local NestJS API to Docker PostgreSQL using DATABASE_URL and Drizzle.

**Architecture:** One pg pool owned by a NestJS service, configured through validated environment variables. PostgreSQL runs in Compose with persistent storage. Health routes distinguish API liveness from database readiness.

**Tech Stack:** Existing NestJS 11, Node.js 20.14.0, Drizzle ORM, node-postgres, PostgreSQL 17, Docker Compose.

**Spec:** ../specs/2026-10-22-backend-database-design.md

## Global constraints

Keep credentials in ignored backend/.env; frontend unchanged; no business tables; no destructive volume deletion or automatic schema synchronization. Preserve GET /.

## Review focus

Missing/invalid URLs fail without leaking credentials; port zero/fractions/out-of-range fail; unavailable database yields 503 while liveness works; idle connections close on application shutdown; configuration loads when running from the repository root as well as backend directory.

## Tasks

- [x] Configuration: add tests for URL/port validation, observe failure, implement shared environment loading and Nest configuration. Track .env.example only.
- [x] Connection: add Drizzle/pg database module with bounded pool/timeouts and shutdown cleanup. Add health HTTP tests for liveness, readiness success and generic failure; observe failure before implementing routes.
- [x] Local database: add backend Compose service with localhost binding, health check and persistent volume; create ignored local credentials and matching DATABASE_URL without overwriting existing environment files.
- [x] Migration tooling: add Drizzle configuration, empty schema and migration journal, and npm database lifecycle/migration scripts. No artificial domain migration.
- [x] Verification: run unit/e2e tests, lint, build; start PostgreSQL and API; query readiness against real database; verify outage/recovery without removing data; update READMEs.

## Execution ledger

- Ruling: Proceed inline with the user's direct instruction to set DATABASE_URL and connect the app. Work in the existing shared workspace so the requested environment and running app stay in the user's checkout. No Git changes are committed automatically.
- Ruling: Use host port 15432 in the generated local .env after Docker failed to bind 5432. Keep the shared example/default at 5432 and document both. Verified the alternate port can bind and the PostgreSQL container is healthy.
- Dependency review: installed stable Drizzle versions compatible with the existing runtime; applied compatible @nestjs/config and Handlebars patches. npm audit now reports 24 moderate advisories and zero high/critical; no breaking automatic audit fixes applied.
- Verification: configuration tests first failed because the feature did not exist, then passed. HTTP tests first failed for the missing database module; localhost socket restrictions required running them outside the sandbox, where all four passed. Build, lint and full TypeScript checking passed. Actual Drizzle migration command succeeded with an empty journal; readiness returned database up, then 503 during an intentional database stop, then up after recovery while liveness remained 200.
- Final checks: 16 unit tests (including actual pg pool shutdown), 4 HTTP tests, lint, build and full TypeScript checking passed. Verified connection and clean application-context shutdown from the repository root. A read-only independent review found no actionable issues; the shutdown test was added while the review ran. Docker PostgreSQL and the local API were left running, with real readiness returning database up.
