# Performance Verification Report

## 1. Environment & Methodology
- **Stack:** Docker Compose local production containers (`postgres:16-alpine`, `zenone-labs-api`, `zenone-labs-web`) on Windows host.
- **Dataset:** 1,000 synthetic tasks owned by an isolated benchmark user (cleaned up immediately after measurement).
- **Database Pool:** TypeORM `pg` pool (`max: 10`, `connectionTimeoutMillis: 5000`, `idleTimeoutMillis: 30000`).

## 2. PostgreSQL Query Plans (`EXPLAIN ANALYZE`, 1,000 tasks)
- **Paginated task list (`ORDER BY due_date ASC, id ASC LIMIT 10`):**
  - Plan: `Index Scan using idx_tasks_owner_due_id on tasks`
  - Execution Time: `0.143 ms`
- **Filtered status count (`owner_id = $1 AND status = 'TODO'`):**
  - Execution Time: `0.251 ms`
- **Indexes present on `tasks`:** `idx_tasks_owner_due_id` and `idx_tasks_owner_created_id`.

## 3. Measured HTTP API Latency (Live Docker API)
| Endpoint | Requests | Concurrency | Errors | p50 (ms) | p95 (ms) |
|---|---|---|---|---|---|
| `GET /health/ready` | 50 | 5 | 0 | 5.92 | 41.36 |
| `GET /tasks?page=1&limit=10` | 50 | 5 | 0 | 22.05 | 54.11 |
| `GET /tasks?status=TODO&overdue=true&today=2026-12-10` | 50 | 5 | 0 | 14.86 | 26.77 |
| `GET /tasks?search=Bench` | 50 | 5 | 0 | 13.45 | 26.80 |
| `GET /tasks/stats?today=2026-12-10` | 50 | 5 | 0 | 10.17 | 15.31 |
| `POST /tasks` | 20 | 1 | 0 | 15.38 | 24.83 |
| `PUT /tasks/:id` | 20 | 1 | 0 | 15.39 | 29.02 |
| `GET /admin/stats` | 50 | 5 | 0 | 10.73 | 31.91 |

## 4. Next.js Production Build Bundle Sizes (`next build`, Next.js 15.5.29)
- **Shared First Load JS:** `103 kB`
- **Route First Load JS:**
  - `/` (`119 kB`), `/_not-found` (`103 kB`), `/admin` (`122 kB`), `/login` (`158 kB`), `/register` (`158 kB`), `/tasks` (`162 kB`), `/dashboard` (`163 kB`).

## 5. Lighthouse Audits (Docker Production Build, Post-Optimization)
Measured with headless Chromium (`npx lighthouse`, mobile throttling) against `http://localhost:3000` (with authenticated session cookies for protected routes, verified via `finalDisplayedUrl`):
| Route | Performance | Accessibility | Best Practices | SEO | LCP | CLS | TBT |
|---|---:|---:|---:|---:|---:|---:|---:|
| `/` (Landing) | `100` | `100` | `96` | `100` | `793 ms` | `0` | `35 ms` |
| `/login` | `98` | `100` | `96` | `100` | `2192 ms` | `0` | `69 ms` |
| `/register` | `98` | `100` | `96` | `100` | `2319 ms` | `0` | `95 ms` |
| `/dashboard` (Auth) | `96` | `100` | `100` | `100` | `2582 ms` | `0.008` | `104 ms` |
| `/tasks` (Auth) | `96` | `100` | `100` | `100` | `2584 ms` | `0` | `111 ms` |
| `/board` (Auth) | `92` | `100` | `100` | `100` | `2893 ms` | `0` | `213 ms` |
| `/admin` (Admin) | `96` | `100` | `100` | `100` | `2646 ms` | `0.010` | `76 ms` |

- **Optimizations Applied:**
  - Added `apps/web/src/app/icon.svg` and `apps/web/public/favicon.ico`, eliminating `/favicon.ico` `404` console errors and raising Best Practices to `100` on all authenticated routes.
  - Updated `/dashboard` loading skeleton (`apps/web/src/app/(protected)/dashboard/page.tsx`) to render both 4-card rows, reducing Dashboard CLS from `0.092` to `0.008`.
  - Remaining `96` Best Practices on `/`, `/login`, `/register` is solely due to the intentional `401` response on `GET /api/auth/me` when unauthenticated.
