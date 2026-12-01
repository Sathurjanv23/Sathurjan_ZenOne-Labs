# TaskFlow

Personal task manager built as a modular monolith with an independent Next.js frontend and NestJS REST API backed by PostgreSQL.

> **Status:** Phase 05.1 release hardening complete (authentication & RBAC hardened, dependency advisories remediated/documented, API & PostgreSQL performance verified, accessibility & E2E stability verified).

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

Start PostgreSQL (e.g., `docker compose up -d postgres`), then:

```bash
# Backend
cd apps/api
npm ci
npm run migration:run
npm run start:dev

# Frontend (in another terminal)
cd apps/web
npm ci
npm run dev
```

## Verification Commands

```bash
# API
cd apps/api
npm run lint
npm run typecheck
npm test
npm run build

# Web
cd apps/web
npm run lint
npm run typecheck
npm test
npm run build
```
