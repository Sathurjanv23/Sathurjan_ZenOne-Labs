# Three-day execution roadmap (Sri Lanka time)
Estimated 20–24 focused hours, not a guarantee. Start December 1 afternoon. Build and deploy core before optional work. Reserve December 4–6 for exam preparation/submission buffer.

| Time block | Phase | Exit gate |
|---|---|---|
| Dec 1 afternoon, 2–3h | 01 foundation | Both apps compile, Compose DB, migrations, CI baseline |
| Dec 1 evening, 4h | 02 auth + CRUD backend | Required six endpoints working; auth/owner integration tests pass; deploy API staging if possible |
| Dec 2 morning, 3–4h | 03 frontend integration | Register, login, tasks CRUD/status/logout real browser flow |
| Dec 2 afternoon, 3h | 04 search/filter/page + stats | Core stable; optional admin only if time permits |
| Dec 2 evening, 1–2h | UI refinement / early full deploy | Neutral responsive UI or owner-supplied DESIGN.md; public live workflow |
| Dec 3 morning, 3h | 05 quality gate | Full CI, Compose, E2E, security tests, actual performance sample |
| Dec 3 afternoon/evening, 3–4h | 06 release | Public frontend/backend, Neon data, README/demo, evidence, incognito smoke |

## Commit format (assessment required)
Use `#<task-number>, <short description>` exactly, e.g.:
```
#1, project setup with frontend and backend
#2, database migrations and docker foundation
#3, secure registration and session authentication
#4, task CRUD and ownership authorization
#5, auth pages and frontend integration
#6, task management UI and status updates
#7, task search filtering and pagination
#8, dashboard statistics and role authorization
#9, automated tests and security hardening
#10, deployment configured and verified
#11, final documentation and release evidence
```
Use chronological real commits, not an artificial backlog or fabricated dates. A small feature branch/PR per phase is optional for solo work, not a company requirement. No stacked PR complexity needed on this deadline; merge reviewed work sequentially or commit directly on main after tests, as owner chooses. No auto-merges or destructive commands without approval. If a gate fails, stop and report the real blocker, then fix before dependent work.

## Cut order
Drop drag-and-drop/board, optional admin, fancy visual extras, extensive load tooling in that order if time tight. Keep search/filter/pagination and meaningful unit tests if feasible, but mandatory auth/CRUD/UI/public deployment/README must work first. Docker is explicitly evaluated and retained. Do not leave broken optional screens or fake buttons. Target initial live build by Dec 2 evening; Dec 3 is hardening not first deployment.
