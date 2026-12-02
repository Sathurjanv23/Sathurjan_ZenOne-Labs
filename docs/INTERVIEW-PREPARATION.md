# Engineering Interview Preparation — TaskFlow

## 1. 60-Second Project Introduction
"TaskFlow is a full-stack personal task management application I built for the ZenOne Labs assessment using Next.js 15, NestJS 11, TypeORM, and PostgreSQL. Users can register and sign in securely, track personal tasks across a Dashboard, a filterable Tasks workspace, and an interactive Kanban Board, while administrators have a dedicated RBAC-protected overview. I focused heavily on production engineering fundamentals: Argon2id password hashing, SHA-256-hashed opaque database sessions with `__Host-` HTTP-only cookies, `Origin`-header CSRF protection, strict `ownerId` query scoping, TypeORM migrations, multi-stage non-root Docker images, and a full CI pipeline covering unit, real PostgreSQL integration, Vitest, and Playwright E2E tests."

## 2. 3-Minute Live Demo Plan
1. **Landing & Architecture (`0:00–0:30`):** Open `/`, explain the Corporate Blue UI and same-origin Next.js `/api/*` rewrite to NestJS + PostgreSQL.
2. **Auth & Validation (`0:30–1:10`):** Register or log in, show inline validation and HTTP-only cookie session persistence on refresh.
3. **Tasks & Timezone (`1:10–1:50`):** Show `/dashboard` stats, create a task in `/tasks` (demonstrating past-date rejection and today/future acceptance), search/filter, and edit.
4. **Kanban Board (`1:50–2:30`):** Open `/board`, drag a task from `To Do` to `In Progress` / `Completed` (persisted via full `PUT /tasks/:id`), refresh to prove persistence, and return to `/dashboard` to show synced stats.
5. **Security & Testing (`2:30–3:00`):** Highlight account isolation, `/admin` RBAC (`403` for `USER`), and automated CI checks.

## 3. 5-Minute Architecture Explanation
- **Topology:** `Browser -> Next.js App Router (Netlify) -> /api/[...path] proxy -> NestJS REST API (Render) -> Neon PostgreSQL`.
- **Why Same-Origin Rewrite:** Keeps auth cookies first-party on the frontend origin, avoids third-party cookie blocking, and keeps `DATABASE_URL` and backend URLs off the client bundle.
- **Data & Auth:** Three core tables (`users`, `sessions`, `tasks`) managed via explicit TypeORM migrations (`synchronize: false`). Sessions are 32-byte random tokens stored as SHA-256 hashes with 24h TTL.
- **Quality & Safety:** DTO validation (`whitelist: true`, `forbidNonWhitelisted: true`), `OriginGuard` CSRF checks, `AuthRateLimitGuard`, `Helmet`, `NoStoreInterceptor`, and composite PostgreSQL indexes (`idx_tasks_owner_due_id`, `idx_tasks_owner_created_id`).

---

## 4. 30 Project-Specific Technical Interview Questions & Answers

1. **Why did you choose Next.js App Router for the frontend?**
   It provides clean file-based routing, fast static optimization for public pages (`/`), client interactivity where needed, and built-in `rewrites()` in `next.config.ts` to proxy `/api/*` as a same-origin BFF layer.
2. **Why did you choose NestJS for the backend?**
   NestJS enforces modular separation (controllers, services, guards, interceptors, pipes) with TypeScript dependency injection and first-class Swagger/OpenAPI integration.
3. **Why PostgreSQL instead of a NoSQL database?**
   TaskFlow has relational integrity (`users` -> `sessions`, `users` -> `tasks` with `ON DELETE CASCADE`), strict `CHECK` constraints on roles/statuses, `DATE`-only `due_date`, and composite indexes for filtered/paginated queries.
4. **Why opaque database sessions instead of stateless JWTs?**
   Opaque sessions stored as SHA-256 hashes in PostgreSQL allow immediate server-side revocation on logout and session rotation on re-login without needing token blocklists or exposing user claims in client storage.
5. **How does Argon2id protect user passwords?**
   Argon2id resists both GPU cracking and side-channel attacks; TaskFlow uses OWASP baseline parameters (`memoryCost: 19456`, `timeCost: 2`, `parallelism: 1`) and runs a dummy verification on unknown emails to prevent timing-based user enumeration.
6. **Why do you hash session tokens with SHA-256 before storing them?**
   If the `sessions` table is ever leaked in a backup or read-only breach, attackers only see SHA-256 digests and cannot replay raw `taskflow_session` cookies.
7. **How do HTTP-only cookies and `__Host-` prefix improve security?**
   `HttpOnly` blocks JavaScript (`document.cookie`) access against XSS; in production, `__Host-taskflow_session` additionally requires `Secure: true`, `Path=/`, and no `Domain`, preventing subdomain cookie injection.
8. **How do you prevent CSRF without a separate CSRF token?**
   `OriginGuard` validates `req.headers.origin === APP_ORIGIN` on all state-changing `/auth/*` and `/tasks/*` endpoints, combined with `SameSite=Lax` cookies.
9. **How is task ownership (IDOR protection) enforced?**
   Every `TasksService` query, update, and delete scopes `ownerId = currentUser.id` in SQL/TypeORM, DTOs reject client-supplied `ownerId` (`forbidNonWhitelisted: true`), and foreign UUIDs return `404`.
10. **How does RBAC work for admin endpoints?**
    `RolesGuard` reads `@Roles(UserRole.ADMIN)` metadata after `SessionAuthGuard` attaches the user, returning `401` if unauthenticated and `403` for `USER` accounts.
11. **How do you prevent privilege escalation during registration?**
    `RegisterDto` only accepts `email` and `password` (`forbidNonWhitelisted: true` rejects `role`), and `UsersService.createUser` hardcodes `UserRole.USER`. Admins are only provisioned via `npm run admin:provision`.
12. **How do PostgreSQL indexes speed up task queries?**
    Composite indexes `idx_tasks_owner_due_id` and `idx_tasks_owner_created_id` allow PostgreSQL to satisfy owner-scoped sorting and pagination via index scans instead of full-table scans.
13. **How does pagination work and why add `task.id` as a tie-breaker?**
    `GET /tasks` uses validated `page`/`limit` offset pagination (`max 100`) with `ORDER BY <sortColumn> <order>, task.id ASC` so tasks with identical due dates never shift between pages.
14. **How is the search filter protected against SQL and wildcard injection?**
    Search uses TypeORM parameterized `:searchPattern` bindings, and `escapeLikePattern` escapes `\`, `%`, and `_` with `ESCAPE '\'` so user input cannot trigger expensive wildcard scans.
15. **Why does `PUT /tasks/:id` require all editable fields instead of `PATCH`?**
    `UpdateTaskDto` implements full-resource replacement (`title`, `description`, `status`, `dueDate`) so every client update explicitly validates the complete task state against `ValidationPipe`.
16. **How does Kanban drag-and-drop persist changes safely?**
    `@dnd-kit/core` triggers `handleMoveTask`, which sends a full `PUT /tasks/:id` payload, disables concurrent moves for that card (`pendingTaskIds`), and only updates UI state after server confirmation—never faking success on failure.
17. **How does TanStack Query synchronize Dashboard, My Tasks, and Kanban Board?**
    All three views share `queryKeys.tasks.*` and `tasksApi`; mutations invalidate `queryKeys.tasks.all`, keeping counts, lists, and board columns synchronized, while `useLogin`/`useLogout` call `queryClient.clear()`.
18. **How did you fix the `TaskFormDialog` input-reset race?**
    `TaskFormDialog` decouples form state initialization from background query refetches (resetting only when `open` or `task?.id` changes) and validates dirty input at submit time.
19. **How does calendar-date and timezone validation work across `Asia/Colombo` and `UTC`?**
    `dueDate` is stored as `YYYY-MM-DD`. The frontend attaches `X-Timezone` (`Intl.DateTimeFormat().resolvedOptions().timeZone`), and the backend validates it (`<= 64` chars, valid IANA zone, fallback `UTC`) via `getCalendarTodayYmd` so midnight boundaries match while preventing arbitrary date spoofing.
20. **Why can existing overdue tasks still be edited and moved on the Kanban board?**
    `TasksService.update` only enforces `dueDate >= today` when `dto.dueDate !== existing.dueDate`, allowing title/description edits and status transitions on overdue tasks without forcing due-date changes.
21. **How does `AllExceptionsFilter` prevent leaking internal details?**
    It maps known HTTP and Postgres errors (`23505` duplicate email -> `409`, payload limit -> `413`) to a structured JSON envelope with `requestId`, and sanitizes logs (`sanitizeString`) to redact passwords, tokens, and Postgres URLs.
22. **Why is `app.set('trust proxy', 1)` enabled only in production?**
    Behind Netlify/Render's reverse proxy, Express needs `trust proxy = 1` so `req.ip` reflects the real client IP for `AuthRateLimitGuard` rather than the proxy IP.
23. **What are the limits of `AuthRateLimitGuard`?**
    It uses an in-memory `Map` bounded to `10,000` keys with TTL eviction; this is ideal for a single API instance but would require Redis if horizontally scaled across multiple replicas.
24. **How does Docker Compose isolate local dev from test and production?**
    Local Compose runs `postgres:16-alpine` on `127.0.0.1:5432` with a named `pgdata` volume; integration tests target a separate `taskflow_test` database, and Neon `production` is never touched by local dev or CI.
25. **Why does `data-source.ts` prefer `DIRECT_URL` over `DATABASE_URL`?**
    Neon's pooled connection (`DATABASE_URL` via PgBouncer) is great for runtime queries, whereas TypeORM schema migrations (`migration:run:prod`) require a direct/unpooled connection (`DIRECT_URL` or `DATABASE_URL_UNPOOLED`).
26. **How do the multi-stage Dockerfiles improve security and image size?**
    Both `apps/api/Dockerfile` and `apps/web/Dockerfile` build in a `builder` stage and copy only production artifacts (`dist` or `.next/standalone`) into a `node:24-alpine` `runner` stage executing as non-root `USER node`.
27. **What does the GitHub Actions CI pipeline verify?**
    `API` (lint, typecheck, Jest unit, PostgreSQL integration, build, migration check), `Web` (lint, typecheck, Vitest, Next.js build), and `E2E` (Playwright against the built stack + PostgreSQL).
28. **How do Render, Netlify, and Neon interact in production?**
    Netlify serves the Next.js UI via OpenNext and proxies `/api/*` through `app/api/[...path]/route.ts` to the Render Docker API; Render validates `Origin === APP_ORIGIN` and queries Neon PostgreSQL over SSL.
29. **What happens during a Render free-tier cold start?**
    After 15 idle minutes, Render spins down the container; the first `/api/*` request wakes it, runs `migration:run:prod`, and serves `/health/ready` once PostgreSQL is reachable.
30. **What are the main known limitations and next improvements?**
    In-memory rate limiting is single-instance, `PUT /tasks/:id` uses last-write-wins without ETags, within-column Kanban order isn't persisted, and live cloud smoke tests await final Render/Netlify deployment.
