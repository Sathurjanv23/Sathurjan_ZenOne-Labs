# Security Audit Report

## 1. Authentication & Session Architecture
- **Password Hashing:** `argon2id` (`memoryCost: 19456`, `timeCost: 2`, `parallelism: 1`) in `apps/api/src/auth/auth.service.ts`. Timing-attack mitigation executes a dummy Argon2id verification on unknown emails and returns an identical `401 INVALID_CREDENTIALS` response.
- **Session Storage:** 32-byte `crypto.randomBytes(32).toString('base64url')` opaque tokens stored exclusively as SHA-256 hex digests in PostgreSQL `sessions` (`expires_at`, 24h TTL).
- **Cookie Security (`apps/api/src/auth/cookie.config.ts`):**
  - Production (`NODE_ENV=production`): `__Host-taskflow_session`, `HttpOnly: true`, `Secure: true`, `SameSite: 'lax'`, `Path: '/'`, no `Domain` attribute.
  - Non-production: `taskflow_session`, `HttpOnly: true`, `Secure: false`, `SameSite: 'lax'`, `Path: '/'`.
- **Session Rotation & Revocation:** `POST /auth/login` revokes any prior session cookie *after* credential verification succeeds (`F-01` fix); `POST /auth/logout` deletes the hashed session row and clears the cookie. Opportunistic bounded cleanup (`cleanupExpiredSessions(100)`) prevents unbounded table growth.
- **Same-Origin Proxy:** `apps/web/next.config.ts` rewrites `/api/:path*` to `BACKEND_URL`, preserving `Cookie`, `Set-Cookie`, `Origin`, and `X-Timezone` headers without exposing `DATABASE_URL` or auth secrets to the browser.

## 2. Authorization & Access Control
- **Task Ownership (IDOR Protection):** All `/tasks` queries, aggregates, updates, and deletes scope `ownerId = currentUser.id` in `TasksService`. Foreign task UUIDs return `404 TASK_NOT_FOUND`. `CreateTaskDto` and `UpdateTaskDto` whitelist fields (`forbidNonWhitelisted: true`), rejecting client-supplied `ownerId`.
- **RBAC:** `RolesGuard` + `@Roles(UserRole.ADMIN)` protects `/admin/stats` and `/admin/users` (`401` unauthenticated, `403` non-admin). Public `POST /auth/register` hardcodes `UserRole.USER`; admin provisioning is restricted to `npm --prefix apps/api run admin:provision`.
- **Cross-Account Cache Isolation:** `useLogin` and `useLogout` in `apps/web/src/hooks/use-auth.ts` call `queryClient.clear()`, purging any prior user's cached tasks, stats, or profile data.

## 3. OWASP Controls Verification
- **SQL Injection:** Parameterized TypeORM queries throughout; search terms escape `\`, `%`, and `_` via `escapeLikePattern` with `ESCAPE '\'`.
- **XSS:** React JSX escaping throughout; zero `dangerouslySetInnerHTML` usages in `apps/web/src`.
- **CSRF:** `OriginGuard` enforces `req.headers.origin === APP_ORIGIN` on all state-changing `/auth/*` and `/tasks/*` endpoints (`403 CSRF_ORIGIN_INVALID` on missing, `null`, or mismatched `Origin`).
- **Rate Limiting & DoS Guards:** `AuthRateLimitGuard` throttles `/auth/register` and `/auth/login` by `path:ip:email` with `429` + `Retry-After` and bounded `maxKeys = 10000` eviction. Global `json({ limit: '100kb' })` + `AllExceptionsFilter` (`413`) + `helmet()` + `Cache-Control: no-store` (`NoStoreInterceptor`) + log sanitization (`sanitize-log.ts`).
- **PostgreSQL TLS:** Neon connection strings enforce `sslmode=require`; certificate verification is never disabled in `data-source.ts` or `app.module.ts`.

## 4. Secret Scanning & Git History
- Scanned all tracked files and full Git history (`git grep`, `git log -S "neon.tech"`).
- **Result:** **0 exposed credentials, tokens, or connection strings.** All `.env` / `.env.*` and `.neon` files are excluded via `.gitignore`; `.env.example` files contain placeholders only.

## 5. Dependency Audit (`npm audit --omit=dev`)
- **`apps/api`:** `0 critical, 0 high, 3 moderate` (`typeorm@0.3.31` transitive `glob@10.5.0` / `minimatch@9.0.9` — `GHSA-3g3m-2fjr-6pw4`, `GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`). Not reachable via untrusted user input or runtime (`AppModule` registers entity/migration classes explicitly); major `typeorm@1.x` upgrade deferred.
- **`apps/web`:** **0 vulnerabilities** (`0 critical, 0 high, 0 moderate, 0 low` in both `npm audit` and `npm audit --omit=dev`) after adding `overrides.postcss: "^8.5.34"` to patch `next@15.5.29`'s nested `postcss@8.4.31` (`GHSA-qx2v-qp2m-jg93`, `GHSA-6g55-p6wh-862q`, `GHSA-fxqj-rqcc-2cmp`, `GHSA-r28c-9q8g-f849`).
- `@dnd-kit/core` / `@dnd-kit/utilities`: Compatible with React 19 and zero audit advisories reported.
