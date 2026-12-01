# TaskFlow — Phase 05.2 acceptance checklist

Mark only verified items. Record evidence/commands and actual outcomes. Aesthetic direction: reference-based auth, proposed consistent workspace theme.

## Design
- [ ] Auth photo composition and opaque right-side white card implemented on desktop (or documented approved fallback).
- [ ] No reference screenshot or unlicensed asset used as runtime background or committed publicly.
- [ ] Asset provenance/license documented; image optimized and locally served.
- [ ] Login and registration have actual fields and no inactive links or fake OAuth.
- [ ] Dashboard, tasks, admin, landing and not-found share visual tokens and branding.
- [ ] Actual dashboard values, task data, role badges and status controls; no invented charts or records.
- [ ] All existing actions and navigation remain functional; no unrelated feature additions.
- [ ] Loading, empty, filtered-empty, error, forbidden and mutation states visually coherent.

## Responsive/accessibility
- [ ] 360, 390, 768, 1024, 1440px widths tested; no horizontal document overflow.
- [ ] Short screens and 200% zoom permit scrolling to all controls.
- [ ] Keyboard navigation, drawer, modal Tab/Shift+Tab, Escape and focus restoration verified.
- [ ] Labels, accessible names, error announcements, contrast, visible focus, reduced motion checked.
- [ ] Mobile status and task actions accessible; desktop/mobile duplicate hidden controls not exposed.
- [ ] Automated accessibility findings and manual limitations recorded; no blanket WCAG claim.

## Functional and security regression
- [ ] Register, login, refresh, logout, session expiry and errors work with real API.
- [ ] Create/edit/delete/status updates persist after reload; full PUT preserves other fields.
- [ ] Dirty input retained on parent rerender/background refetch; forms initialize once per session.
- [ ] Failed mutation preserves input and does not falsely show success.
- [ ] Search, date/status filters, URL sync, pagination, sorting and stats work.
- [ ] User A/B cache and API isolation verified; USER denied admin API, ADMIN view works.
- [ ] Existing API, DB, cookie, CSRF, rate limiting and ownership guards unchanged for visual work.
- [ ] No real secrets, private data or sensitive artifacts committed. Remaining advisories disclosed.

## Quality and delivery
- [ ] Both npm ci, lint, typecheck, unit tests and production builds passed.
- [ ] Real PostgreSQL integration tests passed in disposable DB.
- [ ] Linux production Docker services healthy and proxy readiness verified.
- [ ] Full E2E suite repeated five times with zero retries/failures/unexpected skips (record actual count).
- [ ] Standard CI-equivalent E2E suite passed; no meaningful assertions removed.
- [ ] Actual bundle measurements and Lighthouse/equivalent findings documented or limitations explained.
- [ ] Sanitized desktop and mobile screenshots captured: login, register, dashboard, tasks, dialogs, admin.
- [ ] PR #5 merged and exact main CI verified before start.
- [ ] Feature branch created from latest verified main; focused numbered commits, no fake coauthors.
- [ ] PR opened against main; latest head API/Web/E2E CI passed; no auto-merge.
- [ ] Owner manual merge and subsequent main push CI verified before deployment.
