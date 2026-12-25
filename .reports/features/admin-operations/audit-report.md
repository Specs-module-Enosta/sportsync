# Administrator role completion audit

Date: 2026-12-25
Branch: `feat/admin-complete`

## Verdict

**Not fully complete.** All 13 admin pages and their core API actions are connected and usable. Some platform-level behavior is still missing or only partial: settings are stored but not enforced, partner approval does not preserve rejection reasons, and several user-side workflows that feed admin queues are absent.

## Implemented and verified

| Function | Status | Evidence |
|---|---|---|
| Admin route protection | Implemented | `AdminGuard` wraps all `/quan-tri/*` routes. `/admin`, `/admin/venues`, `/admin/revenue` require `ADMIN`; `/admin/sports` checks role in service. |
| Single admin menu and layout | Implemented | All 13 admin pages import and render `AdminLayout`. |
| Overview dashboard | Implemented | Real counts and alerts from `GET /admin/overview`. Live check returned 200. |
| Player management | Implemented | Search, status filter, lock/unlock with required note, audit log; only PLAYER accounts can be locked. Live list returned 200. |
| Team visibility | Implemented | Search/filter, hide/restore with note, audit log, host notification; hidden teams are excluded from open discovery and bookings are not cancelled. Covered by admin tests. |
| Transactions and refunds | Implemented | Summary, search/type filter, list, per-match refund detail, request/resolve reconciliation. Live list returned 200. |
| Trust score and appeals | Implemented | Search players, view events/history, accept or reject pending appeals with note; acceptance creates a reversing reputation event. Live list returned 200. |
| Review moderation | Implemented | Search/status filter, hide or keep review with note and moderation metadata. Live list returned 200. |
| Violation reports | Implemented | Search, status counts, pending → under verification → closed flow with note and audit. Live list returned 200. |
| Partner venue moderation | Implemented | Search/status filter, suspend/restore with note, audit; suspended venues cannot bypass suspension through owner edits. Live list returned 200. |
| Partner approval | Partial | Pending venues can be approved/rejected, and rejection requires a reason in the UI. The reason is not stored. |
| Revenue reconciliation | Implemented | List/filter statements; confirm or return disputed statements with note. Live list returned 200. |
| System settings screen/API | Partial | Load, save draft, apply with note, maintenance activation with note, validation and audit work. The settings are not consumed by other backend services. Live GET returned 200. |
| Admin notifications | Implemented | Admin can view own notifications and mark them read. Route exists; the sidebar item is removed by user request, but the header bell opens the page. |

## Outstanding items

### 1. Settings are not enforced — high priority

`platform_settings` is written and read only by the admin module. No booking, payment, wallet, match, or public UI code uses these values:

- Maintenance window/message is not enforced and is not shown to users.
- Payment timeout, withdrawal cutoff and booking cancellation cutoff do not change booking/payment behavior.
- Cancellation policy text is not shown in a user-facing policy flow.
- System name and support contact are saved, but the frontend still uses environment/config values for the app name and does not read these contacts from the database.

### 2. Partner approval is not fully auditable — medium priority

- The rejection reason sent by the UI is accepted by the request schema but ignored by the backend decision flow.
- Approval/rejection does not create an `admin_audit_log` record or store the reviewing admin.
- The page already warns that verification documents and rejection history are not stored.

### 3. User-side inputs for moderation queues are incomplete — medium priority

- Backend endpoints exist for submitting violation reports (`POST /reports`) and reputation appeals (`POST /reputation/appeals`), but no frontend screen calls them.
- There is no review creation API or public review list API in the backend, so review moderation can only handle rows that already exist in `match_reviews`.
- Normal user flows do not create reputation events through a dedicated module; trust-score data depends on existing/seeded records or future flows.

### 4. Remaining admin features without a screen — low priority

- Backend sports configuration exists (`PATCH /admin/sports/:code`, admin-only), but there is no admin UI for it.
- Admin audit records are written by many actions, but there is no admin screen that lists `admin_audit_log`; only match-related audit events appear inside refund details.
- There is no admin broadcast/send-notification composer. The current notification page only reads and marks notifications, matching the existing design.

## Checks run

- Docker stack running; admin sign-in returned 200.
- Live read-only checks returned 200 for: `/api/admin/overview`, `/players`, `/teams`, `/transactions`, `/trust-score`, `/reviews`, `/violation-reports`, `/settings`, `/venues`, `/revenue/statements`.
- Backend admin tests: 6/6 pass (`node --test test/admin-operations.test.mjs`).
- Frontend `npm run typecheck` and `npm run lint`: pass.
- UI pages were not viewed in a browser. Mutation actions were not clicked through in the browser.
