# Software Requirements Specification — TaskFlow
Version 1.0 (proposed) | Owner: Sathu | Source: ZenOne assessment pp. 1–5

## 1. Purpose and scope
A publicly deployed personal task manager with independent frontend and REST backend. Each authenticated user creates, views, edits, changes status and deletes their own tasks. Public visitors register or sign in. Optional admin role is limited to a real protected aggregate operational view, not access to other users' private tasks. The app is not a team/project management system.

## 2. Functional requirements and acceptance
| ID | Priority / origin | Requirement | Acceptance |
|---|---|---|---|
| FR-01 | Required, p2 | Register with email and password | Valid unique normalized email creates USER; duplicate handled; password never exposed |
| FR-02 | Required, p2 | Login with secure authentication | Valid credentials create session; invalid credentials rejected with generic error |
| FR-03 | Quality | Current user and logout | Reload preserves valid session; logout revokes session server-side |
| FR-04 | Required, p2 | Create task | Title, description, status, due date stored in PostgreSQL, owner derived from session |
| FR-05 | Required, p2–3 | List all own tasks | All own tasks reachable via pages; empty state; no other owner's data |
| FR-06 | Required, p2–3 | Update task and status | Valid edits persist; invalid or foreign task rejected |
| FR-07 | Required, p2 | Delete task | Confirmation UI; deletion persists and removes task from list |
| FR-08 | Required, p2–3 | Responsive UI and forms | Desktop/mobile usable, validation messages, loading/empty/error states, component structure |
| FR-09 | Bonus, p3,5 | Filter, search, paginate | Status filter, case-insensitive text search, bounded paging, stable order |
| FR-10 | Bonus, p5 | Admin/User authorization | USER denied aggregate admin endpoint; ADMIN allowed; no public role selection |
| FR-11 | Quality/advanced UI | Dashboard and status board | Correct counts across all own tasks, due/overdue state; board only when core complete |
| FR-12 | Quality | Demo account | Public README has dedicated USER demo credentials, synthetic data only; reviewer can register own isolated account |

## 3. Domain rules (design decisions, not explicit employer constraints)
- Title: trimmed, 1–120 characters. Description: 0–2000 characters; empty string allowed. Status: TODO, IN_PROGRESS, COMPLETED (labels To Do, In Progress, Completed). Default TODO. Due date: required valid calendar date `YYYY-MM-DD`, stored as SQL DATE. Past dates allowed. Date-only comparisons use browser local calendar date for display; dashboard passes a validated `today` date to the server. Completed tasks never count as overdue. Any status transition is allowed. No priorities/tags unless all release gates pass.
- Email: trim/lowercase, max 254, unique DB constraint; name optional if implemented consistently. Password: 12–128 characters, no truncation or forced complexity. Use Argon2id. Reject unexpected DTO properties including role, ownerId and passwordHash.
- Users may mutate only their own tasks; missing and foreign IDs both return 404. Admin has no blanket task access. Task deletion is hard delete, confirmed in UI. Session expires after 24 hours absolute; no remember-me.
- Pagination default 10, max 50. Search max 100 characters. Search title/description using parameterized query and escaped wildcard characters; sorting due date then ID by default; optional createdAt sort. Consistent total for filtered results.

## 4. Non-functional requirements
| ID | Requirement / measurable gate |
|---|---|
| NFR-01 | Secure: server-side auth, per-resource owner checks, strong hash, cookie flags, CSRF origin validation, bounded inputs, rate limiting; no committed secrets |
| NFR-02 | Maintainable: feature modules, DTOs, typed API client, migrations, lockfiles, lint/typecheck/build in CI |
| NFR-03 | Performance target (not measured): warm list p95 <500 ms on 1,000 seeded tasks/user, 10 concurrent readers; record environment, errors and actual results; do not claim if unmeasured |
| NFR-04 | Usability: keyboard operation, visible focus, labelled controls, mobile 360px without horizontal overflow; errors announced and status not communicated only by color |
| NFR-05 | Reliability: database persistence across restart; no false success; loading and retry UI; no caching of personalized responses |
| NFR-06 | Public deployment: frontend and backend reachable over HTTPS, migrations applied; Docker reproducible local startup; health checks |
| NFR-07 | Tests: unit tests (bonus), real PostgreSQL integration and browser smoke/E2E, all required CI jobs pass |
| NFR-08 | README: overview, stack, local setup, live frontend/backend URLs, API docs, demo credentials; public repository and required numbered commit format |

## 5. Traceability to assessment
p1 complete system → FR-01–08/NFR-06; p2 auth and CRUD fields → FR-01–07; p3 REST endpoints, validation, errors, filters → FR-08–09/API-CONTRACT/NFR-01; p4 deployment, repo, README → NFR-06/08; p5 code quality/Docker/testing/bonuses → NFR-02/04/07, FR-09–11. Docker is an evaluation criterion, not an optional afterthought. Non-deployed/incomplete submissions are rejected.

## 6. Out of scope and risks
Google OAuth, third-party auth, invitations, email verification/reset, real-time collaboration, notification scheduling, attachments, billing, complex RBAC and analytics are deferred. No real user-sensitive information in demo. The absence of password recovery/email verification is a documented demo limitation. Free-tier sleep, network and provider account verification can delay deployment; start early. Acceptance means demonstrable working requirements, not a guarantee of selection.
