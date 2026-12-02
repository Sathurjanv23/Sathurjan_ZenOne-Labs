# Production Readiness Checklist

## 1. Pre-Deployment Gates (Verified Complete)
- [x] `main` CI green (`46809094176`) and audit branch CI passing
- [x] `synchronize: false` in TypeORM (`apps/api/src/app.module.ts`)
- [x] Reproducible TypeORM migrations (`apps/api/Dockerfile` runs `npm run migration:run:prod && node dist/main`)
- [x] `DIRECT_URL` / `DATABASE_URL_UNPOOLED` / `DATABASE_URL` precedence verified in `apps/api/src/database/data-source.ts`
- [x] Non-root multi-stage Docker images (`USER node`) and `/health` + `/health/ready` probes
- [x] Production cookie config (`__Host-taskflow_session`, `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, no `Domain`)
- [x] `trust proxy` enabled in production (`apps/api/src/main.ts`)
- [x] `OriginGuard` CSRF protection (`Origin === APP_ORIGIN`) and `X-Timezone` calendar alignment
- [x] `demo:seed` and `admin:provision` idempotent CLIs tested on disposable PostgreSQL
- [x] Zero secrets committed in tracked files or Git history

## 2. Live Deployment Gates (Requires Live Deployment)
- [ ] **Merge Audit PR** manually on GitHub into `main`
- [ ] **Neon PostgreSQL:** Copy pooled (`DATABASE_URL`) and direct (`DIRECT_URL`) SSL connection strings from `Zenone Labs` -> `production`
- [ ] **Render Backend:** Deploy Docker service (`Root Directory: apps/api`, `Health Check Path: /health/ready`, `NODE_ENV=production`)
- [ ] **Netlify Frontend:** Deploy Next.js app via `netlify.toml` (`Base: apps/web`, `Publish: .next`, `BACKEND_URL=<Render URL>`)
- [ ] **Exact Origin Lock:** Update `APP_ORIGIN=<Netlify URL>` on Render and redeploy
- [ ] **Seed Demo Account:** Run `npm --prefix apps/api run demo:seed` against Neon `production`
- [ ] **Live HTTPS Smoke Test (Incognito + Mobile):**
  - [ ] Verify `/` landing page, `/register`, `/login`, and `__Host-taskflow_session` cookie
  - [ ] Verify Task CRUD, `/board` Kanban `PUT /tasks/:id`, reload persistence, and `/dashboard` stats
  - [ ] Verify account isolation (second user) and `/admin` RBAC (`403` for `USER`)
  - [ ] Verify `/docs` Swagger UI and Render cold-start recovery
- [ ] **Final README & Email:** Update `Live Links` in `README.md` with verified URLs and send submission email
