<p align="left">
  <img src="apps/web/public/brand/taskflow-logo.svg" alt="TaskFlow logo" height="40" />
</p>

# TaskFlow

Personal task manager built as a modular monolith with an independent Next.js frontend and NestJS REST API backed by PostgreSQL.

> **Status:** Phase 06 release readiness complete (SaaS landing page, Kanban board via `PUT /tasks/:id`, timezone-aligned due-date validation, security audit, Lighthouse verification, and Neon/Render/Netlify deployment configuration).

## Live Links

- **Frontend:** Pending deployment
- **Backend API:** Pending deployment
- **API Docs (Swagger):** Pending deployment

## Tech Stack

- **Runtime:** Node.js `24.18.0` LTS (pinned in `.nvmrc` and `.node-version`)
- **Frontend (`apps/web`):** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide icons, Vitest + Testing Library
- **Backend (`apps/api`):** NestJS 11, TypeScript, TypeORM, PostgreSQL (`pg`), Zod env validation, Helmet, Swagger, Jest
- **Infrastructure:** Docker multi-stage non-root images, Docker Compose, GitHub Actions CI

## Repository Structure

```text
apps/
  web/        Next.js App Router frontend (proxying /api/* to BACKEND_URL)
  api/        NestJS REST API, TypeORM entities & migrations
docs/         Specifications, architecture, API contract, deployment, test plan
compose.yaml  Local PostgreSQL + API + Web stack
```

## Documentation

- [SRS](docs/SRS.md)
- [Architecture & Security](docs/ARCHITECTURE.md)
- [API Contract](docs/API-CONTRACT.md)
- [Design System](docs/DESIGN.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Test Plan](docs/TEST-PLAN.md)
- [Roadmap](docs/ROADMAP.md)
- [Release Checklist](docs/RELEASE-CHECKLIST.md)
- [Security Audit](docs/SECURITY.md)
- [Requirements Traceability](docs/REQUIREMENTS-TRACEABILITY.md)
- [Performance Report](docs/PERFORMANCE.md)

## Local Development

### Prerequisites

- Node.js `24.18.0` (see `.nvmrc`) and npm
- Docker Desktop (for local PostgreSQL or full Compose stack)

### 1. Environment Variables

Copy the example files and adjust local non-production values if needed:

- Root Compose: `.env.example` → `.env`
- API: `apps/api/.env.example` → `apps/api/.env`
- Web: `apps/web/.env.example` → `apps/web/.env`

### 2. Run with Docker Compose

```bash
docker compose up --build -d
docker compose ps
```

- Web UI: `http://localhost:3000`
- API Health: `http://localhost:4000/health` and `http://localhost:4000/health/ready`
- API Swagger: `http://localhost:4000/docs`

### 3. Run Apps Locally (Without Docker for App Processes)

If the Docker `api` or `web` containers are already running on ports `4000` and `3000`, stop them first (keeping `postgres` running and preserving its volume):

```powershell
docker compose stop api web
docker compose up -d postgres
```

Then run commands from the repository root (`C:\Users\User\Desktop\ZenOne-Labs`) using `npm --prefix` (or `cd` into the target app):

```powershell
# Backend (port 4000)
npm --prefix apps/api ci
npm --prefix apps/api run migration:run
npm --prefix apps/api run start:dev

# Frontend (port 3000, in another terminal)
npm --prefix apps/web ci
npm --prefix apps/web run dev
```

### 4. Provision Optional Admin & Demo Accounts

Run `admin:provision` or `demo:seed` against `apps/api` (targets `DIRECT_URL` / `DATABASE_URL`):

```powershell
# Optional Admin account (secret — never publish)
$env:ADMIN_EMAIL="admin@example.com"
$env:ADMIN_PASSWORD="<12-to-128-char-secret>"
npm --prefix apps/api run admin:provision

# Optional idempotent Reviewer Demo USER account (6 synthetic tasks)
$env:DEMO_EMAIL="demo@example.com"
$env:DEMO_PASSWORD="<12-to-128-char-demo-password>"
npm --prefix apps/api run demo:seed
```

### 5. Calendar Date & Timezone Policy

- `dueDate` is stored as a calendar date (`YYYY-MM-DD`).
- Frontend `apiFetch` attaches `X-Timezone` (browser IANA timezone, e.g., `Asia/Colombo`), and `POST /tasks` / `PUT /tasks/:id` validate due dates against `today` in that timezone (defaulting to `UTC` if omitted or invalid).
- Existing overdue tasks remain editable and completable via `PUT /tasks/:id` when `dueDate` is unchanged.

## Verification Commands

```powershell
# API (from repo root)
npm --prefix apps/api run lint
npm --prefix apps/api run typecheck
npm --prefix apps/api test
npm --prefix apps/api run build

# API PostgreSQL Integration Tests (uses isolated taskflow_test DB)
$env:DATABASE_URL="postgresql://taskflow:change-me-local-dev-only@127.0.0.1:5432/taskflow_test"
npm --prefix apps/api run test:int

# Web (from repo root)
npm --prefix apps/web run lint
npm --prefix apps/web run typecheck
npm --prefix apps/web test
npm --prefix apps/web run build
npm --prefix apps/web run test:e2e
```
