# Test and quality plan
Test actual behavior, not implementation details or mock-only happy paths. Use a dedicated disposable PostgreSQL instance in local/CI. Reject test config if it points to production. No invented pass counts or coverage numbers.

| ID | Level | Scenario / expected |
|---|---|---|
| T01 | API integration | Register valid user 201; DB hash != plaintext; response omits secrets |
| T02 | API integration | Concurrent duplicate email (case variant) -> one success and 409; invalid email/short password/role injection -> 400 |
| T03 | API integration | Correct login cookie flags; incorrect/unknown credentials both generic 401; throttle 429 |
| T04 | API integration | Unauthenticated tasks 401; me works; revoked/expired session 401; logout clears cookie |
| T05 | API integration | Create valid task 201; defaults; invalid dates including leap day, status, empty title, overlong values -> 400 |
| T06 | API integration | List and get owned tasks; update title/description/date/status; delete 204 then 404; restart persistence |
| T07 | API integration | Two independently authenticated users: no cross-user list/get/PUT/DELETE; ownerId injection rejected; foreign and missing ID same 404 |
| T08 | API integration | Missing, null, attacker Origin rejected on each mutation (403); valid origin accepted; oversized payload 413 |
| T09 | API integration | Search case-insensitive, SQL-like text safe, wildcard escaping, filter, limit, stable paging, counts, empty result; stats not page-limited |
| T10 | API integration | If admin implemented, USER 403, ADMIN 200, registration cannot set ADMIN; no cross-user task access even for admin |
| T11 | Unit | Auth and task domain validation/date helpers, status counts, role and ownership behavior; meaningful assertions |
| T12 | Frontend component | Login/task form validation, API errors, status/filter interactions, loading/empty states, duplicate submit guard |
| T13 | Playwright | Register → login → create → edit → status → filter → reload → delete → logout → protected route blocked |
| T14 | Playwright | Separate browser contexts for two users; verify UI isolation; mobile 360/390px no overflow; keyboard navigation |
| T15 | Deployment | Real Netlify/Render HTTPS proxy cookie roundtrip including first load, refresh and logout; private no-store; public API docs and health readiness |
| T16 | Docker/CI | Fresh clone, clean `docker compose up --build`, DB health, migration, app readiness, persistent data; lint/typecheck/test/build pass |
| T17 | Security | Secret scan, dependency audit review, no raw session/password/log leaks, no broad CORS or insecure TLS overrides |
| T18 | Performance | Seed 1,000 tasks in test user; warm GET list with 10 concurrent readers, p50/p95/status errors; target p95 <500ms, note environment, cold start separate |

## CI
On PR/push main: use pinned Node, npm ci per app, PostgreSQL service container, apply migrations, lint, typecheck, unit tests, backend integration tests, frontend component tests, production builds. Run Playwright with local app and test database; upload report on failure. Do not skip failing tests, weaken assertions or ignore errors to make green. Review audit results, fix feasible high-risk runtime issues, document remaining limitations. Optional coverage target 80% for core auth/tasks services (not hard claim, avoid coverage gaming).

## Evidence template
Record commit SHA, commands, environment, date/time, pass/fail counts, relevant screenshots, live URLs and known limitations. For manual tests log expected and actual result. Screenshot the real application only; never fake GitHub CI, deployment or load test. Keep screenshots free of credentials and personal data. If bonus tests fail, fix or remove bonus feature honestly without sacrificing core.
