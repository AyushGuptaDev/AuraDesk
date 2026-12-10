# AuraDesk: application architecture and project handoff

Last updated: 2026-12-10 (Asia/Kolkata).

This document preserves the product direction, architecture discussion, and current implementation state so work can continue without the original chat. It is a design baseline, not a claim that all described features exist. Update it when decisions change.

## 1. Product purpose and scope

AuraDesk is an appointment concierge for **one salon**. Customers will log in, converse with an LLM-powered agent, book appointments, and ask about their previous appointments. The application is also a learning and portfolio project, with learning how agents work as an explicit objective.

The intended customer experience is:

1. Log in.
2. Ask about salon services or request an appointment conversationally.
3. Receive real availability based on the salon schedule and existing bookings.
4. Select and explicitly confirm the proposed booking.
5. Receive confirmation only after the backend successfully saves it.
6. Retrieve personal appointment history through the agent or UI.

The customer experience comes first. An admin portal comes later and will let the owner manage settings, timings, services, and appointments. For the initial single-salon setup, keep salon details and fixed hours in code and store the service catalogue in PostgreSQL. Admin development should reuse the same booking rules.

The motivation is to make booking easier for customers and reduce routine scheduling conversations for salon staff. The project should remain understandable rather than accumulate infrastructure merely to resemble a larger production system.

## 2. Decisions and their status

| Topic | Baseline | Status |
| --- | --- | --- |
| Business scope | One salon | Confirmed by user |
| Delivery order | Customer experience first; admin portal later | Confirmed by user |
| Backend | Existing NestJS + TypeScript application | Implemented foundation |
| Frontend | Existing React + Vite + TypeScript application | Scaffold only |
| Database | PostgreSQL in Docker; backend runs locally | Implemented foundation |
| ORM | Drizzle with node-postgres (`pg`) | Confirmed and connected |
| Agent orchestration | LangGraph; reuse LangChain model/tool components where useful | User selected this direction; not implemented |
| Model integration | Standard LLM calls authenticated with a provider key | Confirmed direction |
| Live voice APIs | Do not start with Gemini Live or OpenAI Realtime | User explicitly rejected that initial approach |
| Model provider/model | To be selected; not decided by choosing LangGraph | Open |
| Code organization | Combine salon information and catalogue; keep availability with appointments | Latest simplified design baseline |
| Database organization | One salon's profile and fixed hours stay in code; users, services, and appointments are database tables | Confirmed by user |
| Appointment capacity | One booking at a time versus concurrent staff bookings | Open; affects schema |
| Authentication | Email/password with bcrypt and 15-minute JWT access tokens | Implemented; refresh tokens and revocation are deferred |

Older foundation documents describe their own phases. For application structure, the simplified module design in this document supersedes the earlier suggestion to create separate salon, catalogue, and availability modules.

## 3. What actually exists today

Implemented and present in the repository:

- Two independent npm projects, `backend/` and `frontend/`; no root npm workspace.
- NestJS API scaffold and React/Vite frontend scaffold.
- Validated backend configuration loaded from ignored `backend/.env`.
- PostgreSQL 17 Docker Compose service with localhost binding, health check, and a named persistent volume.
- Shared Drizzle client and bounded PostgreSQL connection pool with timeouts and shutdown cleanup.
- `GET /` returning `Hello World!`.
- `GET /health` for API liveness.
- `GET /health/ready` executing `SELECT 1` through Drizzle.
- Drizzle schema/migration configuration and database lifecycle npm commands.
- Drizzle schema and generated migration for users, services, and appointments. The migration has not yet been applied locally because Docker Desktop is unavailable.
- Email/password registration and login with bcrypt hashing, signed JWT bearer tokens, and a protected current-user endpoint.
- Configuration, lifecycle, and HTTP tests.

Not implemented yet:

- Fixed salon profile and opening-hours configuration, service catalogue APIs, scheduling, and booking operations.
- LangGraph, LangChain, model-provider integration, agent tools, or conversation persistence.
- Customer booking UI or admin portal.

The database foundation was verified during setup with 16 unit tests, 4 HTTP tests, lint, build, and TypeScript checking. Actual connectivity, database outage/recovery, and environment loading from the repository root were also checked. These are historical results; rerun relevant checks after changes.

The backend process started during setup was subsequently stopped at the user's request. PostgreSQL was left running at that time. Do not assume either process is currently running; inspect runtime state when resuming.

## 4. Architecture principles

### One NestJS application

Keep one backend deployment initially. The agent runs inside it; a separate agent microservice is unnecessary for the current scope.

### Shared application services

HTTP controllers and agent tools call the same application services:

```text
Customer UI -> HTTP controller -----+
                                   +-> Application service -> Drizzle -> PostgreSQL
Customer message -> Agent tool ----+
```

Tool handlers do not need to make HTTP calls back into this same backend. Ownership checks and booking rules must live in the shared services, not only in HTTP guards.

### Simple boundaries before more modules

The two initial business modules are:

- `SalonModule`: salon details and opening hours from code configuration, plus offered services from PostgreSQL.
- `AppointmentsModule`: availability calculation, booking operations, and appointment history.

Supporting modules such as authentication, agent orchestration, database access, and health checks still have their own purposes. “Two business modules” does not mean the entire backend contains only two modules.

Do not initially create separate `CatalogModule` or `AvailabilityModule`. A method or a table does not automatically require its own module. Extract more boundaries when actual complexity, reuse, or independently changing behavior justifies them.

### Database tables do not mirror module boundaries

One service may query several tables. For the current single-salon scope, keep salon details and hours in code and keep services and appointments in separate tables because their relationships and lifecycles differ.

Avoid a single settings JSON document containing both service definitions and all bookings. Stable service records let appointments reference a real service through a foreign key and support straightforward future admin updates.

## 5. Proposed folder structure

This is the target structure, not a listing of folders already implemented.

```text
AuraDesk/
├── backend/
│   ├── src/
│   │   ├── main.ts
│   │   ├── app.module.ts
│   │   ├── config/
│   │   │   └── environment.ts
│   │   ├── database/
│   │   │   ├── database.module.ts
│   │   │   ├── database.service.ts
│   │   │   ├── schema.ts
│   │   │   ├── schemas/
│   │   │   │   ├── appointments.schema.ts
│   │   │   │   ├── services.schema.ts
│   │   │   │   └── users.schema.ts
│   │   │   └── seed.ts
│   │   ├── salon/
│   │   │   ├── salon.module.ts
│   │   │   ├── salon.controller.ts
│   │   │   ├── salon.service.ts
│   │   │   └── dto/
│   │   ├── appointments/
│   │   │   ├── appointments.module.ts
│   │   │   ├── appointments.controller.ts
│   │   │   ├── appointments.service.ts
│   │   │   └── dto/
│   │   ├── auth/
│   │   │   ├── auth.module.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── guards/
│   │   │   ├── decorators/
│   │   │   └── dto/
│   │   ├── users/
│   │   ├── agent/
│   │   │   ├── agent.module.ts
│   │   │   ├── agent.controller.ts
│   │   │   ├── agent.service.ts
│   │   │   ├── graph/
│   │   │   │   ├── booking.graph.ts
│   │   │   │   ├── state.ts
│   │   │   │   └── nodes/
│   │   │   ├── tools/
│   │   │   ├── providers/
│   │   │   └── prompts/
│   │   └── health/
│   ├── drizzle/
│   ├── test/
│   ├── drizzle.config.ts
│   ├── compose.yaml
│   ├── .env.example
│   └── .env                    # Local only; ignored by Git
├── frontend/
├── docs/
│   ├── ARCHITECTURE.md          # This handoff document
│   └── superpowers/
└── README.md
```

Keep unit tests beside the relevant source; HTTP/integration tests belong in `backend/test/`. Add files when their responsibilities exist, rather than creating empty folders for every future feature.

Responsibilities:

| Component | Responsibility |
| --- | --- |
| `main.ts` | Bootstrap Nest, enable shutdown hooks, and listen on the configured port |
| `app.module.ts` | Compose feature and infrastructure modules |
| Controllers | HTTP input/output and delegation |
| DTOs | Validate supported request fields |
| `SalonService` | Read salon details, schedule configuration, and service catalogue |
| `AppointmentsService` | Calculate availability; enforce ownership and booking rules; persist appointments |
| `AgentService` | Coordinate conversation execution, trusted context, and LangGraph invocation |
| Agent graph | State, nodes, conditional routes, and confirmation pauses |
| Agent tools | Small validated adapters calling application services |
| Provider integration | Model client/configuration; credentials remain on the backend |
| `database/schema.ts` | Export table definitions used by Drizzle and migration tooling |

Initially, keep focused Drizzle queries in feature services. Extract a feature-specific repository when query complexity warrants it; do not introduce a generic repository framework by default.

## 6. Database design baseline

### Current domain tables

| Table | Contents | Reason |
| --- | --- | --- |
| `users` | UUID, normalized email, password hash, display name, timestamps | Customer identity for JWT authentication and appointment ownership |
| `services` | UUID, name, description, duration in minutes, price in minor units, currency, active flag, timestamps | Catalogue records referenced by appointments |
| `appointments` | UUID, customer FK, service FK, start/end instants, booked price/duration snapshots, status, timestamps | Booking records and appointment history |

The first release supports one salon. Keep its profile and fixed opening hours in code; add a salon table only if the product expands to multiple salons. Closures, breaks, and date overrides need explicit semantics if added; they cannot be inferred by the LLM.

Appointment capacity is unresolved. If we choose multiple staff, the schema also needs booking resources/staff and appropriate service eligibility/schedule rules. If we choose one appointment at a time, start with salon-wide capacity one. Do not silently assume that one salon means only one customer can be served at once.

### Records proposed for later implementation

| Records | Purpose | Decision status |
| --- | --- | --- |
| `refresh_tokens` | Revocable refresh-token lifecycle | Deferred; current authentication uses expiring access tokens only |
| `booking_drafts` | Customer-owned proposal, exact selected terms, expiry, and link to resulting appointment | Recommended confirmation mechanism; exact schema pending |
| `conversations` | Customer ownership and conversation lifecycle | Proposed agent persistence |
| `messages` | Customer-visible conversation history | Proposed; coordinate with graph storage to avoid needless duplication |
| LangGraph checkpoint tables | Persist graph execution state | Use the chosen checkpointer's storage format; do not invent it in advance |

These records are deferred until their lifecycle is needed. Users, services, and appointments are defined in the schema; refresh-token persistence remains undecided.

### Integrity rules

- Use stable IDs and foreign keys for customer/service relationships.
- Store appointment instants as `timestamptz`; evaluate local working hours using the salon timezone. `Asia/Kolkata` is the initial proposed timezone, not an established deployed salon location.
- Store prices as integer minor units with a currency, for example paise for INR.
- Snapshot the booked price and duration so later service edits do not silently alter an existing appointment.
- Require valid start/end intervals and positive service duration.
- Protect against overlapping bookings for the actual chosen capacity/resource model at the database level as well as in application logic.
- Make booking confirmation idempotent and ensure one draft cannot produce several appointments.
- Preserve cancelled appointments for history and exclude them from occupied future time.
- Proposed statuses include `confirmed`, `cancelled`, `completed`, and `no_show`; finalize transitions before implementation.

## 7. How availability and slots work

Do not initially persist every possible slot with a `booked` boolean. Compute available starts from the schedule and bookings:

```text
Opening intervals
+ selected service duration
+ capacity/resource rules
- occupied appointment intervals
= available start times
```

Example: hours 10:00-18:00, service duration 30 minutes, existing booking 11:00-11:30. Starts at 10:00 and 10:30 are available, 11:00 is unavailable, and 11:30 can be available.

The start-time interval and service duration are different concepts. Offering starts every 15 minutes does not mean every service takes 15 minutes. The entire service must fit inside an open, unoccupied interval. Treat intervals as `[start, end)` so back-to-back appointments are possible.

Availability is a snapshot. When confirming a booking, recheck current schedule, service validity, and occupied time, then save atomically. A transaction alone with an unprotected read-then-insert is insufficient against concurrent bookings; use a database constraint or correctly serialized resource locking suitable for the finalized capacity model.

Drafts do not initially reserve slots. If another customer books before confirmation, return a conflict and offer fresh alternatives. Temporary holds are a separate future feature requiring explicit expiry/release behavior.

## 8. Proposed HTTP API

Use `/api/v1` for new product routes. The existing `/` and health routes are currently unprefixed; introducing the product prefix must preserve their documented behavior intentionally.

The authentication routes below are implemented. Other product routes remain proposals. Authentication currently uses unprefixed `/auth` routes; versioned product routes can use `/api/v1` when they are added.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/auth/register` | Create an account and return a JWT |
| POST | `/auth/login` | Authenticate and return a JWT |
| GET | `/auth/me` | Read the current customer profile using a bearer JWT |
| GET | `/api/v1/users/me` | Read own profile |
| PATCH | `/api/v1/users/me` | Update allowed profile fields |
| GET | `/api/v1/salon` | Read salon details and schedule |
| GET | `/api/v1/services` | List active services |
| GET | `/api/v1/availability?serviceId=...&date=...` | Compute available appointment starts |
| POST | `/api/v1/booking-drafts` | Prepare exact booking proposal |
| POST | `/api/v1/booking-drafts/:id/confirm` | Confirm proposal and create appointment |
| GET | `/api/v1/appointments` | List own appointments, with pagination/filtering |
| GET | `/api/v1/appointments/:id` | Read an owned appointment |
| POST | `/api/v1/appointments/:id/cancel` | Candidate cancellation operation, subject to policy |
| POST | `/api/v1/conversations` | Start owned agent conversation |
| GET | `/conversations/:id/messages` | Paginated visible history |
| POST | `/conversations/:id/messages` | Submit message and run agent |

Authenticated operations derive identity from backend authentication, not request/model-provided customer IDs. Whether salon information can be read without login remains a product choice.

Example proposed draft request:

```json
{
  "serviceId": "service-uuid",
  "startsAt": "2026-10-23T10:00:00+05:30"
}
```

The backend calculates end time and price and returns the proposal and expiry. It does not trust a client-selected price or duration. The proposal must identify the selected resource if multiple staff are supported.

Initially, message submission can return a completed agent response. Streaming can be introduced after the tool flow works; its transport and event contract are not decided.

## 9. LangGraph agent design

### Why LangGraph

The user already has some familiarity with LangChain and tool calling and explicitly wants to learn LangGraph. The recommendation therefore changed from a simple provider SDK loop to a small explicit graph.

- Use LangGraph for state, nodes, routing, and later persisted pause/resume.
- Reuse LangChain model integrations and tool definitions where helpful.
- Begin with one agent and a small tool set; no multi-agent system is required.
- Not every node calls an LLM. Validation, authorization, and booking operations are ordinary TypeScript functions.

Start with `model -> tools -> model -> finish`, then add the booking confirmation boundary and persistent checkpoints. Framework selection does not choose the model or make its output authorized.

### Where the agent lives

Our orchestration code lives in `backend/src/agent/` and runs inside NestJS. The selected external provider hosts the model, accessed through a backend-held key and ordinary model API calls. LangGraph/LangChain do not host the model themselves.

### Proposed tools

| Tool | Application operation |
| --- | --- |
| `listServices` | `SalonService.listServices()` |
| `getSalonDetails` | `SalonService.getDetails()` |
| `findAvailableSlots` | `AppointmentsService.findAvailability()` |
| `getMyAppointments` | `AppointmentsService.listForCustomer()` |
| `prepareBooking` | `AppointmentsService.prepareBooking()` |
| `confirmBooking` | Controlled booking confirmation after verified customer approval |
| `cancelMyAppointment` | Candidate cancellation operation after ownership/policy checks |

Names and signatures are provisional. Do not expose a confirmation tool until the server-side confirmation gate exists.

### Tool execution and authorization

1. Authenticate the request and verify the customer owns the conversation.
2. Supply the model with only permitted tools and their structured argument schemas.
3. Receive a requested tool name and arguments from the model.
4. Match against an allowlist, validate arguments, and apply execution limits/timeouts.
5. Inject trusted actor/session context from the backend; do not let model arguments overwrite it.
6. Application services enforce ownership, eligibility, and booking rules.
7. Execute the operation and return a limited structured result.
8. Let the model explain the actual result. Never report success before database success.

For example, `getMyAppointments` does not accept an arbitrary customer ID selected by the LLM. Cancellation verifies ownership even when given an existing appointment ID. The same policies apply to HTTP and tool entry points.

### Confirmation and persistence

Create a backend-owned proposal bound to the customer, service, time, price, expiry, and optional resource. Explicit customer confirmation must refer to that exact proposal. A UI confirmation button is the initial recommended mechanism; natural-language confirmation handling is not yet specified. A model-supplied `confirmed: true` is insufficient authorization.

Resuming graph execution must not duplicate database writes. Use idempotent booking operations and recheck availability after any pause.

Graph state can track messages, selected service/date, suggested times, current proposal, and workflow step. Authenticate ownership of any conversation/thread identifier supplied by the client.

Appointment history comes from the application database, not remembered chat text. Persistent checkpoints require persistent storage; an in-memory saver loses state on restart. Finalize retention and the relationship between messages and checkpoints before implementing durable conversation storage.

## 10. End-to-end booking flow

```text
Customer logs in
    -> Sends a message to an owned conversation
    -> Nest authenticates and passes trusted context into AgentService
    -> LangGraph invokes the LLM with allowed tools
    -> Agent asks for missing service/date details if needed
    -> Availability tool queries real schedule and appointments
    -> Customer selects a proposed time
    -> Backend prepares a booking draft
    -> Customer explicitly confirms the draft
    -> AppointmentsService rechecks rules and commits once
    -> Result returns to the graph and customer UI
```

If unavailable, ask the customer to choose from current alternatives. If the database fails, report failure rather than invent a booking. If the session is invalid, require authentication before protected operations.

## 11. Startup and operational reference

The current backend entry point is `backend/src/main.ts`. It bootstraps `AppModule`, loads configuration, prepares the database pool/client, registers controllers, enables shutdown hooks, and listens on the configured port. Pool creation is lazy: a successful boot alone does not prove the database is reachable; readiness performs the query.

From `backend/`, with an existing valid `.env` and Docker Desktop running:

```powershell
npm ci
npm run db:up
npm run db:migrate
npm run start:dev
```

`start:dev` compiles/watches the source through Nest CLI. For a compiled run, use `npm run build` and `npm run start:prod`, which runs `dist/main`.

For first-time environment setup, copy `.env.example` only if `.env` does not already exist, choose local credentials, and keep Compose credentials and `DATABASE_URL` synchronized. Do not overwrite a working environment file.

Current local defaults/configuration:

- API: port 3000.
- Generated local PostgreSQL host mapping: `127.0.0.1:15432 -> container:5432`.
- Shared `.env.example` defaults to host port 5432; 15432 was selected locally after Docker could not bind 5432.
- Keep `POSTGRES_PORT` and `DATABASE_URL` port aligned.
- Never copy credentials or provider keys into this document or commit them.

```powershell
Invoke-RestMethod http://localhost:3000/health
Invoke-RestMethod http://localhost:3000/health/ready
```

Readiness success is `{ "status": "ok", "database": "up" }`; database failure returns HTTP 503 while liveness can remain healthy.

Stop the API with Ctrl+C. Stop PostgreSQL with `npm run db:down`. Normal Compose shutdown preserves the named data volume. Do not remove volumes to fix routine connection issues; changing environment credentials does not rewrite credentials inside an initialized database volume.

Verification commands:

```powershell
npm test -- --runInBand
npm run test:e2e -- --runInBand
npm run lint
npm run build
```

See [backend setup](../backend/README.md) for operational details and [repository README](../README.md) for both applications.

## 12. Open decisions before product implementation

1. **Capacity:** one simultaneous appointment or multiple staff? This determines overlap enforcement.
2. **JWT lifecycle:** refresh-token rotation and revocation policy if longer sign-in persistence is needed.
3. **Initial services:** names, prices, durations, and whether the first release permits only one service per appointment.
4. **Schedule:** actual weekly hours, breaks/closures, date exceptions, minimum notice, and booking horizon.
5. **Booking policies:** cancellation/rescheduling scope and rules; whether temporary holds are needed later.
6. **LLM:** provider/model, budget, supported languages, and timeout/tool-execution limits.
7. **Conversation storage:** checkpoint integration, message storage, retention, and initial response transport.
8. **Confirmation:** exact UI/API-to-graph resume contract, including expiry and idempotency behavior.

Do not treat these proposals as settled choices just because a future chat lacks the original discussion.

## 13. Suggested implementation order

1. Define initial services and confirm capacity and schedule rules.
2. Implement shared availability and booking rules over the current schema.
3. Add customer-owned appointment history and explicit booking confirmation APIs, protected by JWT auth.
4. Build the small LangGraph agent and validated tools around the existing services.
5. Connect the customer UI, then add persistent conversations and streaming when needed.
6. Add the admin portal to manage the existing data after the customer flow works.

This sequence is a roadmap, not an approved detailed implementation plan. Do not restart completed foundation setup or silently implement unresolved product decisions.

## 14. Guidance for a future chat

Read this document, inspect current code and Git changes, and identify what has changed since this snapshot. Preserve user edits and existing local configuration. Update the implementation-state section as features land.

The user wants engineering judgment: challenge unnecessary complexity and explain trade-offs rather than agreeing automatically. Keep the initial design small. Earlier proposals for many scheduling tables and separate catalogue/availability modules were simplified after that discussion.

At this snapshot, the database foundation changes are present in the working tree and were not automatically committed. Check Git status instead of assuming they are committed or discarding them.

Useful official references consulted during design:

- [NestJS modules](https://docs.nestjs.com/modules)
- [NestJS authorization](https://docs.nestjs.com/security/authorization)
- [Drizzle schema declaration](https://orm.drizzle.team/docs/sql-schema-declaration)
- [LangChain overview](https://docs.langchain.com/oss/javascript/langchain/overview)
- [LangGraph overview](https://docs.langchain.com/oss/javascript/langgraph/overview)
- [LangGraph persistence](https://docs.langchain.com/oss/javascript/langgraph/persistence)

Provider SDKs and framework APIs change. Recheck official documentation and runtime compatibility when implementing rather than copying historical version assumptions.
