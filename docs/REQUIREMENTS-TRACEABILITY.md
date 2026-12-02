# Requirements Traceability Matrix

| Requirement | Implementation | API / UI | Automated Tests | Status |
|---|---|---|---|---|
| User registration & password hashing | `apps/api/src/auth/auth.service.ts`, `users.service.ts` | `POST /auth/register`, `/register` | `app.int-spec.ts`, `auth-forms.test.tsx`, `taskflow.spec.ts` | Complete |
| Session login, rotation & logout | `apps/api/src/auth/auth.controller.ts`, `auth.service.ts` | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` | `app.int-spec.ts`, `cookie.config.spec.ts`, `taskflow.spec.ts` | Complete |
| CSRF Origin & rate limiting | `origin.guard.ts`, `auth-rate-limit.guard.ts` | All write routes, `/auth/register`, `/auth/login` | `origin.guard.spec.ts`, `app.int-spec.ts` | Complete |
| Personal task CRUD & ownership | `tasks.controller.ts`, `tasks.service.ts`, `tasks-workspace.tsx` | `/tasks`, `/tasks/:id`, `/tasks` UI | `app.int-spec.ts`, `tasks-workspace.test.tsx`, `task-form-dialog.test.tsx`, `taskflow.spec.ts` | Complete |
| Date-only validation (`YYYY-MM-DD`) | `is-calendar-date.validator.ts`, `date-utils.ts` | `POST/PUT /tasks`, `GET /tasks/stats` | `is-calendar-date.validator.spec.ts`, `schemas.spec.ts`, `app.int-spec.ts` | Complete |
| Dashboard statistics (Bonus) | `tasks.service.ts` (`getStats`), `dashboard/page.tsx` | `GET /tasks/stats`, `/dashboard` | `app.int-spec.ts`, `dashboard/page.test.tsx`, `taskflow.spec.ts` | Complete |
| Server-side search & filters (Bonus) | `tasks.service.ts`, `list-tasks-query.dto.ts`, `tasks-workspace.tsx` | `GET /tasks?search=&status=&dueFrom=&dueTo=&overdue=` | `app.int-spec.ts`, `tasks-workspace.test.tsx`, `taskflow.spec.ts` | Complete |
| Due-date indicators (Bonus) | `date-utils.ts`, `due-date-badge.tsx` | `/dashboard`, `/tasks`, `/board` | `tasks-workspace.test.tsx`, `taskflow.spec.ts` | Complete |
| Visual Kanban Board (Bonus) | `kanban-board.tsx`, `kanban-column.tsx`, `kanban-task-card.tsx` | `/board` (reuses `GET/POST/PUT/DELETE /tasks`) | `kanban-board.test.tsx`, `taskflow.spec.ts` | Complete |
| SaaS Product Landing Page | `apps/web/src/app/page.tsx`, `landing-header.tsx`, `landing-hero-actions.tsx` | `/` | `page.test.tsx`, `taskflow.spec.ts` | Complete |
| Admin RBAC & provisioning (Bonus) | `roles.guard.ts`, `admin.controller.ts`, `provision-admin.ts`, `admin/page.tsx` | `GET /admin/stats`, `GET /admin/users`, `/admin` | `roles.guard.spec.ts`, `app.int-spec.ts`, `admin/page.test.tsx`, `taskflow.spec.ts` | Complete |
| Health & readiness probes | `health.controller.ts`, `app.module.ts` | `GET /health`, `GET /health/ready` | `health.controller.spec.ts`, Docker healthchecks | Complete |
| Containerization & CI/CD | `compose.yaml`, `apps/*/Dockerfile`, `.github/workflows/ci.yml` | Local Compose + GitHub Actions | `docker compose ps`, CI `API`, `Web`, `E2E` | Complete |
