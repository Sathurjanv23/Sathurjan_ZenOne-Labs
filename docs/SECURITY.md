# Security Architecture and Audit Report

## 1. Authentication Architecture
- **Password Hashing:** Argon2id (`memoryCost: 19456`, `timeCost: 2`, `parallelism: 1`) via `argon2`.
- **Password Policy:** 12–128 characters, trimmed email normalized to lowercase (max 254 chars).
- **Opaque Sessions:** 32 random bytes (`base64url`) stored only as SHA-256 hashes in PostgreSQL `sessions` (`expires_at`, 24h TTL).
- **Session Rotation:** `POST /auth/login` revokes any prior session cookie presented on the request before issuing a new session token and cookie.
- **Cookies:** `httpOnly: true`, `sameSite: 'lax'`, `path: '/'`, `secure: true` and `__Host-taskflow_session` prefix in `production` (`taskflow_session` in non-production).
- **Anti-Enumeration:** Unknown emails and wrong passwords run dummy Argon2id verification and return an identical `401 INVALID_CREDENTIALS` response.
- **Admin Provisioning:** Dedicated CLI (`npm run admin:provision`) using `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Public registration forces `USER` role; CLI refuses to silently promote an existing `USER`.

## 2. Authorization & Data Privacy
- **Ownership Enforcement:** Every `/tasks` query, update, delete, search, filter, and stats aggregate scopes `ownerId = currentUser.id` in SQL/TypeORM. Foreign task UUIDs return `404`.
- **RBAC:** `@Roles(UserRole.ADMIN)` + `RolesGuard` enforces `401` when unauthenticated and `403` for non-admin users.
- **Admin Privacy:** `/admin/stats` returns aggregates only; `/admin/users` projects only `id`, `email`, `role`, `createdAt` (never `passwordHash` or session token hashes). Admins cannot view other users' private task descriptions via `/tasks` or `/admin/*`.

## 3. API Security Controls
- **CSRF Protection:** `OriginGuard` requires `Origin === APP_ORIGIN` on all state-changing routes (`/auth/*`, `/tasks/*`).
- **Rate Limiting:** `AuthRateLimitGuard` throttles `POST /auth/register` and `POST /auth/login` by `path + ip + email` with `429` + `Retry-After`. Production configures `app.set('trust proxy', 1)` for single-hop reverse proxy (Render/Vercel). *Limitation:* in-memory rate-limit buckets are per-instance.
- **Input Validation & Body Limits:** Global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`), `100kb` JSON body limit (`AllExceptionsFilter` returns `413 PAYLOAD_TOO_LARGE`), Helmet security headers, `Cache-Control: no-store` on auth/task/admin endpoints, and `sanitizeString` log sanitization.
- **SQL Injection & LIKE Escaping:** Parameterized TypeORM queries; `escapeLikePattern` escapes `\`, `%`, `_` with `ESCAPE '\'`.

## 4. Dependency Audit Summary (Phase 05.1)
- **API (`apps/api`):**
  - Remediated: upgraded `zod` `^3.24.2` → `^4.6.7`, eliminating **1 high** production advisory (`1243066`).
  - Remaining: **0 critical, 0 high, 4 moderate** (`typeorm@0.3.31` transitive `glob@10.5.0` / `minimatch@9.0.9`, and dev-only `@nestjs/cli` `glob@13.0.6`). Not exposed to untrusted user glob input; major `typeorm@1.x` upgrade deferred.
- **Web (`apps/web`):**
  - Remediated: upgraded `vitest` `^3.0.5` → `^5.1.2` and `@testing-library/jest-dom` → `^8.0.0`, eliminating **2 critical** (`tinypool`) and **2 moderate** (`vitest`, `@vitest/mocker`) dev advisories.
  - Remaining: **0 critical, 1 high, 1 moderate** (`next@15.5.29` internal `postcss@8.4.31` advisories `1117015`, `1124252`, `1130709`, `1139510`). Build-time only on trusted application CSS; Next.js 16 major upgrade deferred.
