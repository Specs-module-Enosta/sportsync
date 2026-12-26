# Report: Player (user role) operations completion

- **Type:** Feature
- **Scope:** Full-stack
- **Branch(es):** `feat/player-complete` (base: current `feat/admin-complete` HEAD)
- **Slug:** `player-operations`
- **Date:** `2026-12-26`
- **Status:** Partial (code complete; migration `0012` applied; live API tested; live UI not viewed)
- **Report path:** `.reports/features/player-operations/report.md`

## Summary

Connected the 11 remaining static player-role pages to real data while keeping the existing layout and design. Added a backend `player` module mounted at `/players` with overview, teams, history, skills, check-in token/attendance, waitlist, bookings and SOS endpoints. New additive table `urgent_player_requests` is covered by migration `0012_pale_tiger_shark.sql`. All backend and frontend checks pass. Migration `0012` was applied to the database and the endpoints were tested live against the running Docker stack (API on `127.0.0.1:8080`, frontend `/api` proxy on `localhost:3000`). Test data was removed after the run. No page was viewed in a browser.

## Acceptance Criteria

| # | Acceptance Criterion | Status | Notes |
|---|---|---|---|
| AC1 | `/players/*` needs a PLAYER session; writes need trusted Origin | Done | `requireAuth` + role check in service; `requireTrustedOrigin` on router |
| AC2 | Overview shows real profile, Trust Score, upcoming, skills, reviews | Done | `GET /players/overview`; ready-to-play toggle uses existing profile API |
| AC3 | My Teams lists real teams with tabs and counts | Done | `GET /players/teams`; tabs and counts are computed from data |
| AC4 | Match history shows real stats, filters and rows | Done | `GET /players/history` |
| AC5 | Skill levels per sport load and save | Done | `GET /players/skills`, `PUT /players/skills/:code` using `player_sport_profiles` |
| AC6 | Captain management shows real hosted team | Done | `GET /players/teams/:id`; sample preview removed |
| AC7 | Captain check-in code with countdown and attendance list | Done | `GET /players/teams/:id/checkin-token` + team detail |
| AC8 | Player check-in verifies code and saves attendance | Done | `POST /players/teams/:id/checkin`; HMAC token, 15-minute expiry, window 3h before to 24h after start |
| AC9 | Waitlist view and remove; join/leave endpoints | Done | `POST/DELETE /players/teams/:id/waitlist`, `POST .../waitlist/:participantId/remove` |
| AC10 | Refund status shows real refunds per member | Done | Team detail returns refunds |
| AC11 | SOS form creates, lists and closes requests | Done | `GET/POST /players/sos`, `POST /players/sos/:id/close`; migration `0012` applied |
| AC12 | Booking status shows real bookings | Done | `GET /players/bookings` |
| AC13 | Existing flows unchanged; static data removed | Done | Existing match tests pass; wired pages no longer use sample data |
| AC14 | Additive migration only | Done | `0012_pale_tiger_shark.sql` creates `urgent_player_requests` only |
| AC15 | Checks pass and report written | Done | See checks below |

## Implementation Status

- **Overall:** Complete in code and API; live UI not viewed in a browser.
- **BE checks (`npm run lint`, `npm test`, `npm run build`, `wrangler --dry-run`):** Pass (`npm test` = 124/124, includes 10 new player tests).
- **FE checks (`npm run typecheck`, `npm run lint`, `npm run build`):** Pass (lint: 0 errors, 0 warnings).
- **Migration:** `npm run db:migrate` applied `0012_pale_tiger_shark` successfully on 2026-12-26.
- **Unimplemented / partial ACs:** None in code. Live API checks pass; pages were not clicked in a browser.
- **Deviations from plan:** The check-in page uses a typed/copied check-in code instead of a camera QR scan, because the frontend has no QR scanner library. The code is still a signed, short-lived token. Waitlist join is available only as an API (player pages show status; there is no "join waitlist" button in Explore/TeamDetails).

## File Changes

| Repo | Status | File | Description |
|---|---|---|---|
| BE | A | `apps/backend/src/modules/player/player.routes.ts` | `/players` routes |
| BE | A | `apps/backend/src/modules/player/player.controller.ts` | Request parsing and responses |
| BE | A | `apps/backend/src/modules/player/player.service.ts` | Role checks, overview/history, check-in token sign/verify, SOS |
| BE | A | `apps/backend/src/modules/player/player.repository.ts` | Teams, skills, bookings, waitlist, attendance, SOS queries |
| BE | A | `apps/backend/src/modules/player/player.schema.ts` | Zod schemas |
| BE | A | `apps/backend/src/db/schema/player.ts` | `urgent_player_requests` table |
| BE | A | `apps/backend/src/db/migrations/0012_pale_tiger_shark.sql` | Additive migration for SOS table |
| BE | A | `apps/backend/src/db/migrations/meta/0012_snapshot.json`, `meta/_journal.json` | Drizzle migration metadata |
| BE | M | `apps/backend/src/db/schema/index.ts` | Export player schema |
| BE | M | `apps/backend/src/app.ts` | Mount `/players` |
| BE | A | `apps/backend/test/player-operations.test.mjs` | Schema, token, role and auth tests |
| FE | A | `apps/frontend/src/lib/player-api.ts` | Player API client, validators, label helpers |
| FE | A | `apps/frontend/src/pages/player/PlayerStates.tsx` | Shared loading/error/empty blocks and money/date helpers |
| FE | M | `apps/frontend/src/pages/player/PlayerOverview.tsx` | Real overview data |
| FE | M | `apps/frontend/src/pages/player/PlayerMyTeams.tsx` | Real team list and tabs |
| FE | M | `apps/frontend/src/pages/player/PlayerMatchHistory.tsx` | Real history and filters |
| FE | M | `apps/frontend/src/pages/player/PlayerSportSkillLevels.tsx` | Real skill levels and saving |
| FE | M | `apps/frontend/src/pages/player/TeamCaptainManagement.tsx` | Real hosted team manager |
| FE | M | `apps/frontend/src/pages/player/TeamCaptainCheckInQrCode.tsx` | Real check-in code and attendance list |
| FE | M | `apps/frontend/src/pages/player/PlayerQrCheckIn.tsx` | Real check-in form |
| FE | M | `apps/frontend/src/pages/player/TeamCaptainRefundStatus.tsx` | Real refunds per member |
| FE | M | `apps/frontend/src/pages/player/TeamCaptainWaitlistWithdrawals.tsx` | Real waitlist and withdrawals |
| FE | M | `apps/frontend/src/pages/player/PostUrgentPlayerRequest.tsx` | Real SOS form, list and close |
| FE | M | `apps/frontend/src/pages/player/VenueBookingStatus.tsx` | Real booking status |

## Review Results

- **Verdict:** Approve with open items.
- **AC satisfaction:** AC1–AC15 Done (live verification pending).

### Findings

**Critical**
- None.

**High**
- None.

**Medium**
- Check-in code replaces camera QR scanning. Fix (if needed): add a camera/QR scanner library to the frontend and encode the same token.

**Low / Nitpicks**
- No "join waitlist" button in Explore/TeamDetails; only API and captain waitlist view exist.
- SOS requests do not send notifications to nearby players (no geo-location data or radius delivery job exists).
- App `new Date()` and the DB `now()` default have a small clock offset (about 26 seconds in the live test); `closed_at` can be slightly earlier than `created_at` for SOS rows. No code change made.

## Testing Results

### Unit / Build / Bundle Checks
- Backend `npm run lint`: Pass.
- Backend `npm test`: Pass, 124/124 tests (10 new player tests).
- Backend `npm run build`: Pass.
- Backend `npx wrangler deploy --dry-run --env staging`: Pass.
- Frontend `npm run typecheck`: Pass.
- Frontend `npm run lint`: Pass (0 errors, 0 warnings).
- Frontend `npm run build`: Pass.

### API / Integration Checks (live, Docker stack)
- Signed in as seeded `player@sportsync.dev` via `POST /users/signIn` (direct to `127.0.0.1:8080` and through the frontend proxy `localhost:3000/api`).
- Auth: `GET /players/overview` without cookie -> 401. `PUT /players/skills/BADMINTON` with a bad `Origin` -> 403.
- GET endpoints (overview, teams all/upcoming/history, history, skills, bookings, sos): 200. `teams?scope=bogus` -> 400.
- `PUT /players/skills/BADMINTON` level 3 -> 200, then `GET /players/skills` shows `selfLevel: 3`. Level 9 -> 400.
- Temporary fixture (venue, court, 2 slots, 2 bookings, 2 match rooms, participants) created, then removed.
- Team detail, check-in token, check-in: valid token -> 200 and `attendanceStatus: PRESENT`; bad token -> 400.
- SOS: create -> 201; duplicate -> 409; bad radius -> 400; list shows OPEN; close -> 200 CLOSED; list shows CLOSED.
- Waitlist on a full room: join -> 201 position 1; duplicate join -> 409; team detail shows WAITLISTED; leave -> 200 WITHDRAWN; host remove -> 200 REMOVED; unknown id -> 409.
- Bookings list and `bookingId` filter -> 200.
- Cleanup verified: `match_rooms` = 0, `urgent_player_requests` = 0, test skill row removed.
- UI pages were not viewed in a browser.

## Open Items / Follow-ups

- View the wired player pages in a browser and click the main actions.
- Optional: add a "join waitlist" button in team discovery and SOS notifications for nearby players.
- Commit, push or deploy only when authorized.
