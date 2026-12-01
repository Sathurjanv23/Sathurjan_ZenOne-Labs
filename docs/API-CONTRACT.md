# REST API contract
Backend base: direct `https://<backend>/`; browser calls equivalent `/api/...` via Next rewrite. JSON; ISO timestamps in UTC and date-only dueDate. All auth/task/admin responses `Cache-Control: no-store`. For writes send Origin equal to configured frontend origin; use JSON Content-Type for requests with bodies. Cookie auth; Swagger cookie scheme and origin instructions. No public admin password.

| Method/path | Access | Success |
|---|---|---|
| POST /auth/register | Public + Origin | 201 user |
| POST /auth/login | Public + Origin | 200 user + session cookie |
| GET /auth/me | Session | 200 user |
| POST /auth/logout | Origin, idempotent | 204, clears/revokes cookie |
| GET /tasks | Session | 200 paginated own tasks |
| POST /tasks | Session + Origin | 201 task |
| GET /tasks/stats | Session | 200 aggregate own counts & completion % |
| GET /tasks/:id | Session | 200 own task (quality addition) |
| PUT /tasks/:id | Session + Origin | 200 full replacement of editable task fields |
| DELETE /tasks/:id | Session + Origin | 204 |
| GET /admin/stats | ADMIN | 200 platform user & task aggregates |
| GET /admin/users | ADMIN | 200 paginated user summaries (`id, email, role, createdAt`) |
| GET /health | Public | 200 liveness |
| GET /health/ready | Public | 200 or 503 |
| GET /docs | Public, optional config | Swagger UI |

Register/login body `{ "email":"reviewer@example.com", "password":"example-password-not-real" }`. User response `{ "id":"<uuid>","email":"reviewer@example.com","role":"USER" }`. Do not return tokens or hashes. Register duplicate 409; bad login 401 generic.

Task create body `{ "title":"Prepare report", "description":"Draft first version", "status":"TODO", "dueDate":"2026-12-05" }`. Create may default status TODO and description empty. PUT requires title, description, status and dueDate; UI uses full form or current task plus changed status. Task response includes id, title, description, status, dueDate, createdAt, updatedAt. Owner ID unnecessary in response. UUID params validated. Define static /tasks/stats route before /tasks/:id.

GET `/tasks?page=1&limit=10&status=TODO&search=report&dueFrom=2026-12-01&dueTo=2026-12-31&overdue=false&today=2026-12-01&sort=dueDate&order=asc`. Defaults page=1, limit=10 (max 50), sort=dueDate, order=asc. `status` omitted means all. `search` matches title or description case-insensitively with escaped LIKE wildcards. `sort` allowlist dueDate/createdAt, `order` asc/desc, deterministic id tie-break. Page bounded positive integer (<=10000). Return `{ "items":[], "page":1,"limit":10,"total":0,"totalPages":0 }`. Stats `/tasks/stats?today=2026-12-01` returns `{ "total":0,"todo":0,"inProgress":0,"completed":0,"overdue":0,"dueToday":0,"upcoming":0,"completionPercentage":0,"today":"2026-12-01" }` across all owned tasks independent of page and filters; `overdue` strict `< today` and not completed, `upcoming` next 7 days (`> today` and `<= today + 7d`) and not completed. Admin `/admin/stats` returns `{ "totalUsers":0,"userCount":0,"adminCount":0,"totalTasks":0,"todoTasks":0,"inProgressTasks":0,"completedTasks":0 }`, and `/admin/users?page=1&limit=10&search=` returns paginated `{ id, email, role, createdAt }` (never password hashes or session tokens).

Error envelope `{ "statusCode":400,"code":"VALIDATION_ERROR","message":"Invalid input","fieldErrors":{"title":["Title is required"]},"requestId":"<id>" }`. fieldErrors optional. Codes: 400 validation/malformed UUID, 401 invalid/missing/expired session or credentials, 403 CSRF/role forbidden, 404 missing or foreign task, 409 duplicate email, 429 throttle (Retry-After where possible), 500 generic unexpected, 503 readiness unavailable. Use 413 for oversized bodies. Error codes stable; never echo secrets. Document exact implemented schema in OpenAPI and update this file if needed.
