# Architecture and security design
## 1. Architecture
Modular monolith, two independently deployable apps, one database. Keep auth and business rules in NestJS, not Next.js. No unnecessary abstractions.

```mermaid
flowchart LR
  B[Browser] -->|HTTPS same origin /api| W[Next.js on Netlify]
  W -->|HTTPS rewrite| A[NestJS on Render]
  A --> G[Session guard and origin validation]
  G --> S[Auth / Tasks / Admin services]
  S --> R[TypeORM repositories]
  R -->|TLS| P[(Neon PostgreSQL)]
```
Browser fetches `/api/auth/...` and `/api/tasks/...`; Next rewrite `/api/:path*` to `${BACKEND_URL}/:path*`. Nest exposes exact assessment paths without `/api` prefix. Use same-origin proxy locally as well. No direct browser-to-DB calls. Treat frontend route guards as UX only; Nest always enforces access. Verify live proxy preserves Cookie, Set-Cookie and Origin. Use no-store for authenticated responses and no service-worker caching. If proxy fails, fix proxy or deploy same-origin frontend/backend reverse proxy; never disable security to work around cookies.

## 2. Repository structure
```
apps/web/             Next.js, app/(auth), app/(app), features/{auth,tasks,admin}, components/ui, lib/api, styles
apps/api/             NestJS, src/{auth,users,tasks,admin,health,common,config,database}, migrations, test
apps/web/Dockerfile
apps/api/Dockerfile
compose.yaml
.github/workflows/ci.yml
docs/                 SRS, API contract, architecture, design, tests, deployment
README.md
.env.example          placeholders only
```
Independent npm lockfiles and scripts in each app; avoid unnecessary workspace tooling. Use a common pinned Node LTS version and document exact resolved versions. TypeORM entities not sent directly; explicit response mapping. Controllers handle HTTP; services enforce domain logic; TypeORM repositories execute parameterized operations. Global validation pipe, exception filter and request ID interceptor. Config validation fail fast. Swagger generated from DTOs (no actual secrets in examples).

## 3. Database design
```mermaid
erDiagram
  USERS ||--o{ TASKS : owns
  USERS ||--o{ SESSIONS : authenticates
  USERS { uuid id PK
    string email UK
    string password_hash
    string role
    timestamptz created_at
    timestamptz updated_at }
  TASKS { uuid id PK
    uuid owner_id FK
    string title
    string description
    string status
    date due_date
    timestamptz created_at
    timestamptz updated_at }
  SESSIONS { uuid id PK
    uuid user_id FK
    string token_hash UK
    timestamptz expires_at
    timestamptz created_at }
```
Use NOT NULL for all listed columns, email unique and normalized, check constraints for role/status, DB-generated UUID or application crypto UUID consistently. FK ownership with cascade on user deletion; no user-delete API required. Index tasks(owner_id,due_date,id), tasks(owner_id,status,due_date,id), sessions(token_hash unique), sessions(user_id), sessions(expires_at). Add createdAt index only if measured needed. SQL DATE maps to string, not JS Date, to avoid timezone shifting. Migrations versioned; never synchronize schema in production. Use bounded pooled runtime connection and direct connection for migrations; TLS certificate verification enabled in cloud, never disable globally. Use separate least-privilege runtime role where practical and document if same role used for demo. Local test DB is disposable, never production.

## 4. Authentication flow
Register: validate → normalize → Argon2id hash (at least OWASP baseline 19 MiB, 2 iterations, parallelism 1; benchmark) → insert USER with unique DB constraint → 201, no session until login. Login: validate → rate limit → find user and verify hash (dummy hash for missing account) → generate 32 cryptographically random bytes, base64url → store SHA-256 token hash and expiry (24h) → return user summary and Set-Cookie. No raw tokens in DB, response JSON, logs or browser storage. Session guard hashes cookie and looks up unexpired session joined with user; role from DB. Logout deletes session and expires same cookie; old cookie unusable. Clean expired sessions periodically or via bounded maintenance command. On login rotate token; never accept session IDs from body/query. No JWT necessary: assessment explicitly permits sessions.

Cookie production `__Host-taskflow_session` (Secure, HttpOnly, SameSite=Lax, Path=/, no Domain, Max-Age 86400). Local HTTP use separate `taskflow_session` without Secure; only in explicit development/test mode. Clear cookie using matching attributes. Never allow insecure prod settings. Frontend credentials same-origin, no third-party cookies. On 401 clear client auth state and redirect safely to login. No unsanitized return URL.

## 5. Threat model and controls
| Threat | Control / verify |
|---|---|
| IDOR / broken access control | Every task read/update/delete query contains owner ID from session; atomic scoped mutation and affected rows check; cross-user tests |
| Role escalation / mass assignment | DTO whitelist + reject unknown fields; no role assignment in public registration; role guard; admin created via protected CLI only |
| CSRF | For all state-changing browser endpoints including register/login/logout require exact trusted Origin, reject missing/null/mismatched Origin; JSON body when body required; SameSite cookie defense-in-depth. Document curl Origin header. Verify no GET mutations. No broad CORS; allow none unless explicitly needed; never wildcard credentials. |
| Brute force / resource exhaustion | Throttle auth using normalized account and verified network identity; do not blindly trust forwarded IP headers; cap payloads, password size, list limit and query length. In-memory limiter only single instance; document limitation. Test 429 and legitimate reviewer use. |
| SQL injection/XSS | Bound parameters, escaped LIKE patterns; React text rendering, no unsafe HTML; helmet and appropriate frontend CSP/frame/referrer protections tested, not blanket unsafe bypass |
| Session theft | HTTPS, Secure/HttpOnly cookie, hash at rest, expiration and revocation; no sensitive logs; no-store |
| Secret leakage | Gitignore all actual env files, server-only DB credentials, redact Authorization/Cookie/password and DB URLs, scan commits before push; rotate if exposed |
| Sensitive errors | Standard error envelope, no stack or SQL details in production; request IDs; log sanitized operational detail |
| Dependency risks | Lockfiles, review audit findings and patch compatible versions; no force upgrades or hiding failures |

## 6. Deployment and performance
Separate web/API Docker multi-stage non-root runtime; Compose with PostgreSQL volume, health checks and migrations; production Render listens on 0.0.0.0:$PORT. `/health` liveness, `/health/ready` bounded DB check returning 503 on failure. Use pagination, projected columns, aggregate counts in SQL, query indexes and debounced search; avoid N+1. Do not cache private data at edge. Use TanStack Query if compatible, clear cache at logout/account change; invalidate list/counts on successful mutations. Provide retry for GET only (bounded) and never blindly retry writes. Avoid fake metrics and unnecessary Redis/Kubernetes.
