# DESIGN.md — provisional UI contract
Owner will supply Pinterest/reference images later. Do not lock aesthetic decisions or copy proprietary assets. Preserve features, routes, security, APIs and tests during visual redesign.

## Screens
- /login: brand, email/password, accessible show password, submit/loading/error, register link, demo guidance if configured.
- /register: email/password, rules, confirmation UI, login link. No fake OAuth buttons.
- /dashboard: sidebar/topbar, total/to do/in progress/completed/overdue cards if stats implemented; clear create button and task list or summary.
- /tasks: searchable/filterable paginated list, task status badge, due date, edit/delete actions, create/edit dialog or page. Accessible confirmation dialog. Mobile cards or responsive layout. All tasks reachable, no hidden actions.
- /admin: optional only after core; role-gated aggregate cards and no private data.
- Optional board: separate view after release gates; use accessible status buttons/selects; no mandatory drag-and-drop. No mock persistent data in production.

## UI foundations
Tailwind + accessible shadcn/ui primitives where useful, Lucide icons, neutral color tokens in CSS variables for background/surface/text/muted/primary/border/danger/success. Use a consistent spacing scale, 8px-ish radius, readable type, small restrained transitions. Design tokens and components separated from application logic. Avoid generic excessive gradients/glows, decorative charts, random animations, and stock imagery. Desktop sidebar collapses to mobile navigation; 360px viewport usable.

## State handling
Every data view has loading, empty, success and error/retry states. Disable duplicate form submissions; keep valid values on failure; focus first invalid control; inline field errors and accessible announcements. Avoid optimistic writes unless correct rollback; use confirmed server response. Clear user-scoped query caches at logout or auth loss. Status is text plus color; overdue computed on local date without timezone conversion; preserve keyboard access and focus return.

## Redesign handoff
Owner can replace this file with chosen visual references, tokens, layout and examples. Agent must inventory current screens, preserve workflows and accessible interactions, update shared styles/components only as needed, run existing unit/E2E/build, capture desktop and mobile screenshots, and report any deviations. No changes to API/data model for aesthetic reasons. Do not claim screenshots or audit results without evidence.
