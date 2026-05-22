# HMS — Hospital Management System

Production-grade foundation for a real-time hospital management system. NestJS + Next.js + Postgres + Redis + Socket.IO. Monorepo via npm workspaces.

## MVP modules

- **Patient registration + EHR** — demographics, allergies, encounters, vitals, prescriptions
- **Appointments + OPD queue** — booking, check-in, token board (real-time WebSocket)
- **Ward / bed management** — admit, transfer, discharge, live bed board (real-time WebSocket)
- **Billing** — invoices, items, payments, auto-generation from admissions

## Quick start (Docker)

```bash
cp .env.example .env
docker compose up -d --build
# First time only:
docker compose exec api npx prisma migrate deploy
docker compose exec api npx prisma db seed
```

Open:

- Web UI:  http://localhost:3000
- API:     http://localhost:4000
- Swagger: http://localhost:4000/api/docs
- Health:  http://localhost:4000/health

**Login** with any seeded user (`password123` for all):

| Email | Role |
|---|---|
| `admin@hms.local` | ADMIN |
| `dr.smith@hms.local` | DOCTOR |
| `nurse@hms.local` | NURSE |
| `reception@hms.local` | RECEPTIONIST |
| `billing@hms.local` | BILLING |

## Local development (without Docker)

You still need Postgres + Redis running — easiest is `docker compose up -d postgres redis`.

```bash
npm install
npm run prisma:migrate
npm run prisma:seed
npm run dev      # API on :4000, Web on :3000
```

## Repo layout

```
apps/api          NestJS + Prisma backend
apps/web          Next.js 14 (App Router) frontend
packages/shared   Cross-cutting types/enums used by both
docker-compose.yml
CLAUDE.md         Architecture + conventions (read this before extending)
```

## Architecture in one paragraph

Every mutating HTTP write fires a Redis pub/sub message; namespaced Socket.IO gateways subscribe and re-emit to connected browsers. This decouples the WebSocket layer from business logic and lets the API scale horizontally without sticky-session hacks. All routes are JWT-protected by default (global `JwtAuthGuard`); `@Roles(...)` decorators provide RBAC; a global audit interceptor records every state change to `AuditEvent`.

See **`CLAUDE.md`** for module-by-module details, conventions for adding new features, and an explicit list of security gaps before this could ship to a real hospital.
