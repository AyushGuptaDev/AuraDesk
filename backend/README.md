# AuraDesk backend

NestJS runs locally and connects to Docker PostgreSQL 17 through Drizzle ORM
and a shared node-postgres connection pool. Node.js 20.14.0, npm 10.7.0 and
Docker Desktop with Linux containers are required.

## Start locally

Run from `backend/` in PowerShell:

```powershell
npm ci
# First setup only; preserve .env if it already exists.
Copy-Item .env.example .env
```

Edit `.env`: choose a local password, replace `JWT_SECRET` with a private random
value of at least 32 bytes, then set the matching `POSTGRES_PASSWORD` and
`DATABASE_URL`. Keep database name, user and host port synchronized too.
URL-encode special characters in the URL's username/password. `.env` is ignored
by Git; `.env.example` contains example values only. Shell environment values
override the file.

```powershell
npm run db:up
npm run db:migrate
npm run start:dev
```

The current machine's generated `.env` uses `127.0.0.1:15432` for PostgreSQL
because Docker could not bind host port 5432. The example uses 5432; change
`POSTGRES_PORT` and the port in `DATABASE_URL` together if needed. The container
always listens on port 5432 internally.

| Variable | Purpose |
| --- | --- |
| `PORT` | API port, default 3000; integer 1 through 65535 |
| `JWT_SECRET` | Random secret used to sign access tokens; at least 32 bytes |
| `DATABASE_URL` | Required PostgreSQL URL used by NestJS and Drizzle CLI |
| `POSTGRES_USER` | Local container database user |
| `POSTGRES_PASSWORD` | Local container database password |
| `POSTGRES_DB` | Local container database name |
| `POSTGRES_PORT` | PostgreSQL host port, default 5432 |

API configuration loads `.env` relative to the backend source/build location,
so running `npm run start:dev --prefix backend` from the repository root also
works. For an existing external PostgreSQL database, set `DATABASE_URL` and
skip `db:up`; the `POSTGRES_*` variables are only for the local Compose service.

## Health and database access

```powershell
Invoke-RestMethod http://localhost:3000/health
Invoke-RestMethod http://localhost:3000/health/ready
```

- `/` retains the scaffold's `Hello World!` response.
- `/health` returns HTTP 200 and `{ "status": "ok" }` independently of PostgreSQL.
- `/health/ready` executes `SELECT 1` through Drizzle. Success returns HTTP 200
  and `{ "status": "ok", "database": "up" }`; failures return HTTP 503 and
  `{ "status": "error", "database": "down" }` without driver details.

Inject `DatabaseService` from `DatabaseModule` in future feature modules and
use `database.db` for Drizzle queries. The service owns one bounded pool,
connection/query timeouts and shutdown cleanup. The API can start during a
database outage; readiness reports the outage and recovers after reconnecting.

## Schema and migrations

Define tables in `src/database/schemas/` and export them from `src/database/schema.ts`, then run:

```powershell
npm run db:generate
# Review generated SQL in drizzle/ and commit it with schema changes.
npm run db:migrate
# Optional local database browser:
npm run db:studio
```

The initial domain migration creates users, services, and appointments.
Migrations are explicit and do not run automatically on API startup. Avoid
schema push for tracked application changes.

## Public salon APIs

| Request | Response |
| --- | --- |
| `GET /api/v1/salon` | Salon details and weekly opening hours |
| `GET /api/v1/services` | Active services from PostgreSQL |
| `GET /api/v1/availability?date=2026-12-21` | Available start times and the services that fit each one |

Pass a date as `YYYY-MM-DD` in the salon timezone (`Asia/Kolkata`). Add
`time=11:00` to check one local start time, `serviceId=<uuid>` to check one
service, or both. Starts are offered every 15 minutes. Each slot includes
the local time and a UTC start timestamp. Each offered service includes its
UTC end timestamp. Closed days and days without matching availability return
an empty `slots` array. Add active rows to the services table to populate the
catalogue and availability.

## Booking and appointment history

Send `Authorization: Bearer <token>` to both endpoints.

- `POST /api/v1/appointments` confirms a booking. Send the service's UUID as
  `serviceId` and the slot's ISO timestamp as `startsAt`. The server calculates
  the end time and price and returns `409 Conflict` if the slot has been taken.
- `GET /api/v1/appointments?page=1&limit=10` lists the signed-in customer's
  appointments by start time, newest first. It returns `appointments`, `page`,
  `limit`, and `hasNextPage`. The default page size is 10 and the maximum is 50.

## Authentication

`POST /auth/register` creates a customer account and returns a 15-minute JWT.
`POST /auth/login` returns a token for valid credentials. Send it as a bearer
token to `GET /auth/me`. Passwords are stored as bcrypt hashes. The `JWT_SECRET`
must be a private random value; the example value is only a placeholder.
Passwords must be 8–15 printable ASCII characters; letters, numbers, and
punctuation are accepted, while spaces, emoji, and other Unicode characters
are rejected.

## Stop and troubleshoot

Stop the local API with Ctrl+C; Nest closes its connection pool.

```powershell
npm run db:logs
npm run db:down
```

The named volume retains database data when Compose stops or recreates the
container. Removing volumes deletes database data. Changing `POSTGRES_*` in
`.env` does not change credentials in an already initialized volume: update
the existing database deliberately or restore matching configuration.

If Docker is unavailable, start Docker Desktop with Linux containers. If a
host port cannot be bound, choose an available `POSTGRES_PORT` and update
`DATABASE_URL` to match, then rerun `db:up`. For HTTP 503, check Docker health,
the host port, credentials and the database name. Never paste real connection
URLs into logs or issue reports.

## Verification

```powershell
npm test -- --runInBand
npm run test:e2e -- --runInBand
npm run lint
npm run build
```

Unit and HTTP tests do not require PostgreSQL; HTTP tests replace only the
database boundary and use test-only configuration. Verify the actual database
connection using `/health/ready` after `db:up` and `db:migrate`.
