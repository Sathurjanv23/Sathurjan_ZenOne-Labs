# Release checklist and submission
- [ ] Public GitHub repository opens in incognito; no private assessment/email, secrets or unrelated files; real numbered commits.
- [ ] README overview, screenshots (actual), stack, local setup incl env/migrations/demo, Docker command, API docs, frontend/backend public URLs, USER demo credentials, limitations and test commands.
- [ ] README or linked docs explain architecture, auth flow, DB design, authorization, security tradeoffs and why modular monolith.
- [ ] Frontend and backend live HTTPS; backend health/readiness and API docs reachable; registration, login, all task CRUD and status operations persist against Neon; reload and logout work.
- [ ] Cross-user access rejected; invalid input, expired session, wrong origin, unauthorized roles and injection scenarios verified.
- [ ] Docker clean build and startup; tests/CI real green status on released commit; no skipped failing tests or fabricated results; report known gaps.
- [ ] Responsive 360px/desktop, keyboard operation, no broken links, no dummy buttons, no private data in demo or screenshots.
- [ ] If optional features included, validate actual search/page/counts/admin authorization; if omitted, document without claiming bonus.
- [ ] Test public workflow in fresh browser after idle; note free-tier cold start; keep accounts and DB active through review period.
- [ ] Owner can explain registration, sessions, owner-scoped query, migrations, proxy, deployment and tests without relying on agent. Check assessment AI policy; accurately disclose assistance if requested or required.

## Evidence report template
Release SHA: TBD | Date/time: TBD | Frontend: TBD | Backend: TBD | Swagger: TBD | CI run: TBD | Test commands/pass counts: TBD | Performance sample/environment: TBD | Known limitations: TBD. Fill with real values only; omit claims not verified.

## Submission email (reply to original email; replace placeholders only with verified public values)
Dear ZenOne Labs Team,

Thank you for the opportunity to complete the Full-Stack Developer Internship Assessment. Please find my TaskFlow submission below:

GitHub repository: [public URL]
Live frontend: [URL]
Live backend: [URL]
API documentation: [URL]
Demo credentials: [README link or dedicated demo user details]

The repository includes setup instructions, Docker configuration, architecture documentation, and automated tests. [Mention only actual verified features and any relevant hosting limitation.]

Thank you for reviewing my submission. I look forward to your feedback.

Best regards,
Sathurjan [verify name spelling]
