# TaskFlow — Phase 05.2 UI design contract

**Direction:** Professional Corporate Blue | **Owner:** Sathu | **Project:** ZenOne Labs assessment

## 1. Source and scope
The owner supplied one reference: `auth-reference.webp`, a light-grey canvas with a large rounded office-photo panel and a white floating login card on the right. Use its composition, contrast, spacing and restrained blue accent as inspiration, not as a screenshot to reproduce literally. No dashboard reference was supplied; the dashboard, tasks and admin styling below is a proposed extension of the same visual language. Maintain the existing product name TaskFlow. This file supersedes the provisional visual guidance only; existing SRS, API, security and test contracts remain authoritative. No new business features.

## 2. Visual foundations
Use existing Tailwind and CSS-variable conventions. Consolidate tokens into globals.css and shared components; avoid hard-coded page-specific colors. Proposed light-theme tokens:

| Token | Value | Use |
|---|---|---|
| primary | #1967D2 | Primary actions, links, selected navigation |
| primary-hover | #1557B5 | Hover/active |
| primary-soft | #EAF2FF | Selected navigation, informational backgrounds |
| canvas | #F3F5F7 | Outer app background |
| surface | #FFFFFF | Cards, table, form |
| surface-muted | #F8FAFC | Secondary surfaces |
| text | #101828 | Headings and body |
| muted | #667085 | Secondary text |
| border | #E4E7EC | Decorative separators |
| input-border | #98A2B3 | Form control boundary where needed |
| focus | #1967D2 | Visible focus ring |
| danger | #B42318 | Error and destructive actions |
| danger-soft | #FEF3F2 | Error background |
| success | #067647 | Completed |
| success-soft | #ECFDF3 | Completed background |
| warning | #92400E | Due today / warning |
| warning-soft | #FFFAEB | Warning background |
| todo | #475467 | To Do |
| todo-soft | #F2F4F7 | To Do background |

Verify contrast in actual rendered states (4.5:1 normal text, 3:1 large text and relevant non-text control boundaries). Adjust token shades if necessary. Never rely on color alone. Typography: Inter if a locally available, appropriately licensed font is practical; otherwise system sans-serif. No external runtime font requests required. Use readable weights 400/500/600/700, 28–36px auth headings, 24–30px app page titles, 18–20px section headings, 14–16px body and 12–13px metadata. Use tabular numbers for statistics. Spacing scale: 4, 8, 12, 16, 20, 24, 32, 40, 48px. Cards 12–16px radius, controls 8–10px radius, auth CTA pill, badges pill. Subtle borders and low-elevation shadows; no neon, excessive gradients, glass effects, oversized marketing banners or decorative charts. Motion 120–180ms, respect reduced motion. Use existing icon library; consistent 18–20px icons.

## 3. Authentication screens
Desktop (>=1024px): full-height grey canvas, centered content frame max width about 1360px, outer margin/padding 40–64px as space allows. Large rounded photo frame (16–20px corners), min-height approximately 600px but never clip content on short screens. Photo covers frame; composition places people/activity on the left, leaving the right for the form. Position an opaque white card on the right with generous inset (roughly 6–9% of frame), width 380–440px, padding 32–40px, 16px radius and very subtle shadow. Keep photo muted naturally; use a restrained scrim only if needed. Do not put form text directly on the busy photo. TaskFlow logo/wordmark above heading or inside card; concise product copy. Form labels above fields, inputs 44–48px high, full-width blue CTA 44–48px high, focus/error states, accessible password visibility control. Keep links and validation visible; natural scrolling on short or zoomed screens. Register card may be taller than login: frame must accommodate it without overflow.

Login: heading “Welcome back” or “Sign in”; email and password, show/hide password, actual submit, loading and errors, register link. Register: heading “Create your account”; email, password and confirmation, actual 12–128 character password policy (verify code), mismatch errors, real submit, link to login. Preserve registration redirect, login session restoration, duplicate email, 429 and service failure handling. No Name field, fake Google button, password reset, remember-me toggle, terms checkbox or social link unless already implemented (not in approved scope). Demo guidance only if a real normal-user demo is configured, never publish admin credentials.

Tablet 768–1023px: reduce outer margins and card width; if photo crowds form, use a compact image strip or split layout with no overlap. Mobile <768px: form-first white card on light canvas, 16–24px padding, full-width controls, optional small decorative photo strip; hide large background image if it would harm readability or performance. Support 360px and 200% zoom. Keep browser autofill, password manager compatibility and native keyboard behavior. Decorative image has empty alt / is CSS background. No text baked into runtime assets.

## 4. Image and licensing policy
Reference is private design input, not a production image. It contains an existing UI and third-party photo. Do not use the full reference screenshot as a background, crop out its photo for publication, trace its logo or commit it to the public repository. Use a separate original, owner-provided rights-cleared, or explicitly licensed office photograph with similar composition. Save optimized local asset as `apps/web/public/images/auth-office.webp` (or existing equivalent). Target <=250KB where quality allows, width 1400–1800px, no remote hotlinks, logos, watermarks or embedded text. Maintain `docs/ASSET-LICENSES.md` with source and rights for published assets. If no approved image exists, use a polished locally implemented neutral blue/grey graphic or solid panel temporarily, report the missing image and ask the owner to replace it; do not block functionality or hosting. Use responsive loading; decorative images must not impair input interaction. Avoid loading desktop-size imagery on mobile when feasible.

## 5. App shell (dashboard/tasks/admin)
The shared authenticated app uses a white sidebar 232–248px on wide screens, a slim white top bar (about 64px), and pale-grey content background. TaskFlow wordmark top-left. Show only real routes: Dashboard, My Tasks, Admin (verified ADMIN only). Active link uses pale blue fill and blue icon/text, with aria-current. User email, role where relevant, and real logout in an accessible account area. No fake settings, notifications, board, search or navigation items. Desktop content padding 24–32px, content max width about 1440px. At tablet widths use compact navigation or drawer; at mobile use actual hamburger drawer and single-column content with 16px padding. Keep mobile drawer keyboard accessible and dismissible; no content obscured by fixed chrome.

## 6. Dashboard
Page header: “Overview” or “Dashboard”, short subtitle, primary New task action. Render actual authenticated stats only. Use compact responsive metric cards for Total, To Do, In Progress, Completed; secondary row for Overdue, Due Today, Upcoming (7 days). Each card uses meaningful icon, label, number and real clickable filter link where existing functionality supports it. Use a completion progress bar with visible numeric percent and accessible progress semantics. Upcoming/recent preview only when existing data supports it; retain actual existing preview and empty states. Do not create fabricated trends, growth arrows, charts, calendar widgets or productivity scores. Cards wrap four/two/one as available; prioritize clarity over ornamental whitespace.

## 7. My Tasks workspace
Title + New task primary action, concise subtitle. Place search, status, due-date range, overdue/today controls and sorting inside a restrained responsive toolbar. Keep active chips, Clear filters, existing URL sync and page size (10/20/50). Table in a white surface with clear header and row separators; align Title/Description, Status, Due date, Actions to actual existing fields. Status select remains a working accessible control; provide text status badges. Show date-only value and due-date badge without UTC shift. Avoid hiding important action labels behind hover. Mobile: card list with title, description, status, due date and visible edit/delete controls; no duplicated active controls in accessibility tree. Show total and actual page metadata, previous/next controls and sensible disabled states. Keep loading skeletons, filtered no-results, empty first-task CTA, errors and retry separate. Use existing server pagination, not fake client data.

## 8. Create/edit and deletion dialogs
White modal with overlay, width 480–560px, mobile responsive width and scrollable content; clear heading, description, Title, Description, Status, Due date; Cancel and real Create task / Save changes actions. Keep focus trap, Escape, return focus, labelled dialog and inline errors. **Critical:** preserve conditional mount and stable per-task key/defaultValues; no reset effect that overwrites active typing. Pending state prevents double submission; preserve dirty input on recoverable errors. Keep full PUT payload, status update semantics and date-only behavior. Delete confirmation names task; cancel default focus, destructive confirm visually distinct; no accidental deletion. Use current behavior and tests as authoritative.

## 9. Admin
Use same app shell and tokens. Admin heading, explanatory subtitle and actual platform statistics, counts by role/status only if returned by API. Safe paginated user overview with email, role, createdAt (and ID only if useful). Role pills are text + color. Preserve search/pagination where already supported. Do not add role editing, impersonation, user deletion, private task details or public admin credentials. USER cannot see admin navigation; forbidden experience remains functional, and backend authorization remains unchanged.

## 10. Public landing, system states and accessibility
Keep `/` session-aware, simple branding and actual sign-in/register or dashboard links. Use the same palette, concise copy, optionally a matching decorative asset if licensed. Avoid a large fake marketing website. Style not-found, forbidden, error, empty, loading and toast states consistently. Every interactive control has a visible label or accessible name; no decorative pseudo-controls. Maintain heading hierarchy, keyboard navigation, focus indication, status announcements, contrast and reduced motion. Validate narrow desktop, 360/390/768/1024/1440px and 200% zoom. No horizontal document overflow.

## 11. Implementation boundary
UI changes only: shared styling, layout, reusable UI components, visual assets and presentation-specific tests. Preserve API endpoints, DTOs, database, migration, authentication, ownership and RBAC. Keep same-origin proxy, cookie settings, session rotation and cache isolation. If a genuine existing security or functional issue is found, report it separately; make a focused fix only when needed for safe delivery and document the reason. Preserve all existing meaningful tests and CI gates. Actual rendered application is the deliverable, not a mockup. Follow the acceptance checklist and master prompt.
