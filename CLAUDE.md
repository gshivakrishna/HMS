# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project at a glance

A hospital management system covering four MVP workflows:

- **Patient registration + EHR** (demographics, allergies, encounters, vitals, prescriptions)
- **Appointments + OPD queue** with real-time token board
- **Ward / bed management** with real-time bed occupancy board
- **Billing** (invoices, line items, payments, auto-generation from admissions)

The stack is an npm-workspaces monorepo: **NestJS** API + **Next.js 14** web + **Prisma/Postgres** + **Redis** pub/sub + **Socket.IO** gateways. Real-time uses Redis fan-out so the WebSocket layer scales horizontally.

This is a **starter foundation**, not a production-deployed system. Security hardening, HIPAA controls, audit retention policies, encryption at rest, and clinical validation are explicitly out of scope (see [Security gaps](#security-gaps-explicitly-not-done)).

## Commands

Run everything from the repo root unless noted.

```bash
# First-time bring-up
cp .env.example .env
docker compose up -d                    # Postgres + Redis + API + Web
npm install                             # install workspaces (only needed for local non-Docker dev)
npm run prisma:migrate                  # apply DB migrations (creates the schema)
npm run prisma:seed                     # seed users, doctors, patient, ward/beds

# Day-to-day
npm run dev                             # API on :4000 + Web on :3000 (parallel)
npm run dev:api
npm run dev:web
npm run build                           # build shared + api + web
npm test                                # run all workspace tests (Jest configured; no specs written yet)
npm run lint                            # lint all workspaces

# Prisma
npm run prisma:studio                   # GUI at :5555
npm --workspace @hms/api exec prisma migrate dev --name <change>
npm --workspace @hms/api exec prisma generate   # after schema edits

# Single Jest test (from apps/api)
npm --workspace @hms/api exec jest -- path/to/file.spec.ts -t "test name"

# Docker
npm run docker:up                       # full stack
npm run docker:down
npm run docker:logs
```

**Seeded credentials** (all `password123`): `admin@hms.local`, `dr.smith@hms.local`, `nurse@hms.local`, `reception@hms.local`, `billing@hms.local`.

**Swagger** at `http://localhost:4000/api/docs`, **health** at `http://localhost:4000/health`.

## Architecture

### Workspace layout

```
apps/api          NestJS + Prisma + Socket.IO + Redis pub/sub
apps/web          Next.js 14 (App Router) + Tailwind + React Query + socket.io-client
packages/shared   Cross-cutting enums (Role, AppointmentStatus, BedStatus, RealtimeEvents)
```

Both apps consume `@hms/shared` via tsconfig path aliases so enums and event names cannot drift between client and server.

### Real-time fan-out (the load-bearing piece)

State changes flow through Redis pub/sub even when there's only one API instance — this isolates the WebSocket transport from business logic and makes horizontal scaling trivial.

```
HTTP write          →  Service                  →  RealtimeService.publish(channel, payload)
(POST/PATCH)            (e.g. AppointmentsService)    │
                                                      ▼  (Redis PUBLISH)
                                              ┌───────────────┐
                                              │ Redis pub/sub │
                                              └───────┬───────┘
                                                      │  (every API instance receives)
                                                      ▼
                                              Gateway.onModuleInit subscribes
                                                      │
                                                      ▼  server.emit('queue:updated', …)
                                              Socket.IO clients (browsers)
```

Channels live in `packages/shared/src/index.ts → RealtimeEvents`. Gateways are in `apps/api/src/opd-queue/opd-queue.gateway.ts` and `apps/api/src/wards/wards.gateway.ts`. They run on **namespaced** Socket.IO endpoints (`/ws/opd`, `/ws/wards`) so the frontend connects to one URL but listens on per-feature channels.

**When you add a new realtime feature**: (1) add an event name to `RealtimeEvents`; (2) call `realtime.publish(...)` from the service after the DB write; (3) subscribe in a gateway and `server.emit(...)` to clients; (4) on the frontend, call `useNamespaceSocket('/ws/<name>', ...)` and `qc.invalidateQueries(...)` when the event arrives.

### Auth model

- JWT bearer tokens (Passport `passport-jwt` strategy) — secret in `JWT_SECRET`.
- `JwtAuthGuard` is registered **globally** in `AuthModule`, so every route is protected by default. Opt out with `@Public()` (only `/auth/login` and `/health`).
- `RolesGuard` (also global) checks `@Roles(...)` metadata. Five roles: `ADMIN`, `DOCTOR`, `NURSE`, `RECEPTIONIST`, `BILLING`. See the controllers for who can do what.
- The frontend persists the token in `localStorage` via Zustand (`apps/web/src/lib/auth.ts`); the `AuthGate` component redirects unauthenticated users to `/login`.

### Audit log

A global `AuditInterceptor` writes one `AuditEvent` row per mutating HTTP request (POST/PATCH/PUT/DELETE). GETs are intentionally skipped — if you need read-access auditing for protected resources (e.g. EHR reads), call `AuditService.record(...)` explicitly in the service. Audit rows store `userId`, `action`, `entity`, `entityId`, `ipAddress`, `userAgent`, plus request metadata.

### Module → entity ownership

| Module | Owns | Notes |
|---|---|---|
| `auth` | `User` login, JWT | Bcrypt hash, no password reset flow yet |
| `patients` | `Patient`, `Allergy` | MRN auto-generated if not supplied |
| `doctors` | `Doctor` (1:1 with `User`) | Read-only listing — admins create via DB/seed |
| `appointments` | `Appointment` + state machine | Time conflicts checked at creation; transition methods own token assignment |
| `opd-queue` | (no entity) | Read-only view + WebSocket gateway over today's appointments |
| `wards` | `Ward`, `Bed` | Bed status changes broadcast the entire board |
| `admissions` | `Admission` | Wrapped in `prisma.$transaction`: writes `Admission` + flips `Bed.status` atomically |
| `encounters` | `Encounter`, `VitalSign`, `Prescription` | EHR root; linked back to `Appointment` 1:1 when applicable |
| `billing` | `Invoice`, `InvoiceItem`, `Payment` | `recompute()` recalculates totals/status after every mutation; tax is a flat 5% (`TAX_RATE` in `billing.service.ts`) |
| `audit` | `AuditEvent` | Write-only from interceptor; no UI yet |

### Prisma conventions

- Decimal columns for money — **never `Number`** in calculations once read from DB. Use `Number(decimal)` only at the formatting boundary.
- All state-change services that touch multiple rows use `prisma.$transaction` (see `AdmissionsService.admit/discharge/transfer` and `BillingService.addItem/pay`).
- Migrations live under `apps/api/prisma/migrations` (committed; `prisma migrate deploy` runs in the API Dockerfile entrypoint).

### Frontend conventions

**API calls** — always use the `api<T>()` helper from `apps/web/src/lib/api.ts`; never call `fetch` directly. It attaches the JWT and prefixes `/api`.

**CSS utility classes** — `globals.css` defines `.input`, `.label`, `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.card`, `.badge`. Use these instead of raw Tailwind on form elements and buttons.

**Tailwind brand colors** — custom teal palette: `teal-600` (#0f766e), `teal-900` (#134e4a), `teal-300` (#5eead4).

## Security gaps (explicitly not done)

Treat the following as **TODO before any real deployment** — call them out if the user asks to ship:

- No password reset / MFA / lockout / rate limiting on `/auth/login`.
- JWTs are not rotated; no refresh-token flow; tokens are stored in `localStorage` (vulnerable to XSS — move to httpOnly cookies if Next.js auth is hardened).
- `JWT_SECRET` defaults to a placeholder; CI must inject a real one.
- No PHI encryption at rest (Postgres-level encryption / column-level encryption / KMS).
- Audit log has no retention policy or tamper-evidence.
- WebSocket connections are not authenticated — anyone who can reach the namespace receives broadcasts. Add a connection-auth handshake before exposing externally.
- No CSRF protection on cookie-based flows (currently bearer-token only, so not yet relevant).
- Helmet is enabled but CSP is default; tighten before exposing the web app.
- HIPAA / GDPR / DPDP compliance is out of scope — this is a clinical-workflow prototype.

## When you add a new module

1. Generate folder under `apps/api/src/<feature>/` with `*.module.ts`, `*.service.ts`, `*.controller.ts`, and `dto/`.
2. Add it to `AppModule.imports` in `apps/api/src/app.module.ts`.
3. Decorate routes with `@Roles(...)` (every route is JWT-protected by default — explicit role gating is required for non-admin reads).
4. If the feature is real-time, follow the [fan-out pattern](#real-time-fan-out-the-load-bearing-piece) above.
5. Add a Prisma model + migration; regenerate the client with `npm --workspace @hms/api exec prisma generate`.

## When you add a new frontend page

1. Create `apps/web/src/app/<route>/page.tsx`.
2. Wrap in `<Shell>` (provides nav, auth gate, sign-out).
3. Data fetching: `useQuery` with `queryKey: ['<resource>', ...filters]` and `api<T>('/<path>')`.
4. Mutations: `useMutation` + `qc.invalidateQueries({ queryKey: [...] })` in `onSuccess`.
5. For live views: `useNamespaceSocket('/ws/<name>', (socket) => socket.on('<event>', invalidate))`.
