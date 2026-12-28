# Report: Guest (not signed in) operations completion

- **Type:** Feature
- **Scope:** Full-stack
- **Branch(es):** `feat/guest-complete` (base: current `feat/player-complete` HEAD; tree also carries earlier uncommitted player work)
- **Slug:** `guest-operations`
- **Date:** `2026-12-26`
- **Status:** Partial (code and live API done; live UI not viewed in a browser)
- **Report path:** `.reports/features/guest-operations/report.md`

## Summary

Connected the guest (not signed in) pages to real public data while keeping the existing layout. Added a read-only backend `public-discovery` module mounted at `/public/teams` and `/public/sos`, with strict query/ID validation, public-safe projections and tests. Wired `GuestExploreTeams`, `GuestTeamDetails`, `GuestFindUrgentPlayers`, `GuestVenueMap` and `Home` to real public teams, team detail, SOS and venue data. `GuestVenueDetails`, `PartnerVenues`, `VenueDetails`, `SignIn` and `SignUp` keep their current working behavior. No migration was added or applied. Backend and frontend checks pass. Live endpoints were tested on the running Docker stack against Neon with a temporary fixture, then the fixture was removed. No page was viewed in a browser.

## Acceptance Criteria

| # | Acceptance Criterion | Status | Notes |
|---|---|---|---|
| AC1 | Public discovery APIs need no session, validate strictly, 400 before DB, 503 without DB in Node and Worker | Done | `GET /public/teams`, `/public/teams/:id`, `/public/sos`; tests cover both runtimes |
| AC2 | `GET /public/teams` lists visible open teams with free places, optional search/sport, public fields only | Done | Up to 100; excludes hidden/closed/full/inactive; no emails/phones/user IDs/payment refs |
| AC3 | `GET /public/teams/:id` returns public detail with members, contributions, collected amount; 404 otherwise | Done | Host display name, active members, successful deposit contributions only |
| AC4 | `GET /public/sos` lists active open SOS requests with optional `sport`/`radius` filters | Done | Only visible open rooms with free places |
| AC5 | `GuestExploreTeams` uses real teams/SOS with search, sport filters, SOS preview, states and detail links | Done | Sample data removed; URL query keeps search/sport |
| AC6 | `GuestTeamDetails` loads public team by id/matchId, real data and states; join -> login; share works | Done | Share shows real public link and copies it |
| AC7 | `GuestFindUrgentPlayers` shows real SOS grouped by start, sport counts, radius filter, states | Done | Fake GPS sample removed; radius filter is the SOS broadcast radius |
| AC8 | `GuestVenueMap` keeps illustrative map, lists real venues for today with search/sport/area filters | Done | Links to `/chi-tiet-san-khach?id=&date=`; map is labelled illustrative |
| AC9 | `Home` shows up to two real venues for today and passes search/sport to guest explore | Done | Loading/error/retry/empty states added |
| AC10 | Existing guest/auth flows stay unchanged; no new migration | Done | No schema change |
| AC11 | Legacy auth-recovery mock screens, Google Maps integration, actions without login | Done (non-goal) | Not linked from active sign-in/sign-up; need email/OTP provider |
| AC12 | Backend/frontend checks pass; reports written | Done | See checks below |

## Implementation Status

- **Overall:** Complete in code and live API; live UI not viewed.
- **BE checks (`npm run lint`, `npm test`, `npm run build`, `wrangler --dry-run`):** Pass (`npm test` = 132/132, includes 8 new public discovery tests).
- **FE checks (`npm run typecheck`, `npm run lint`, `npm run build`):** Pass (lint: 0 errors, 0 warnings).
- **Unimplemented / partial ACs:** None in code. Browser UI was not clicked or viewed.
- **Deviations from plan:** `GuestTeamDetails` shows aggregate fund and successful contributions (display name, deposit amount, paid time) without payment references or bank data. Team description shows "Đội chưa có mô tả." because the schema has no team description field. SOS radius filter filters by the request's broadcast radius (`radiusKm <= selected`), not guest GPS distance because the schema has no coordinates.

## File Changes

| Repo | Status | File | Description |
|---|---|---|---|
| BE | A | `apps/backend/src/modules/public-discovery/public-discovery.schema.ts` | Strict Zod query/ID schemas |
| BE | A | `apps/backend/src/modules/public-discovery/public-discovery.repository.ts` | Public team, detail and SOS SQL, safe mapping |
| BE | A | `apps/backend/src/modules/public-discovery/public-discovery.service.ts` | List/detail services, 404 for missing teams |
| BE | A | `apps/backend/src/modules/public-discovery/public-discovery.routes.ts` | `/public/teams`, `/public/teams/:id`, `/public/sos` routes |
| BE | M | `apps/backend/src/app.ts` | Mount public discovery routes |
| BE | A | `apps/backend/test/public-discovery.test.mjs` | Schema, SQL, mapping, Node/Worker route tests |
| BE | M | `apps/backend/README.md` | Public discovery API docs |
| FE | A | `apps/frontend/src/lib/public-discovery-api.ts` | Public API client and response validation |
| FE | A | `apps/frontend/src/lib/guest-format.ts` | Guest display and date/time helpers |
| FE | M | `apps/frontend/src/pages/public/Home.tsx` | Real featured venues and explore query params |
| FE | M | `apps/frontend/src/pages/public/GuestExploreTeams.tsx` | Real teams/SOS, search/filter, states |
| FE | M | `apps/frontend/src/pages/public/GuestTeamDetails.tsx` | Real team detail, fund/members/contributions, share/copy |
| FE | M | `apps/frontend/src/pages/public/GuestFindUrgentPlayers.tsx` | Real SOS list, sport/radius filters, grouping |
| FE | M | `apps/frontend/src/pages/public/GuestVenueMap.tsx` | Real venue list with filters and map illustration |
| FE | M | `apps/frontend/README.md` | Guest discovery flow docs |

## Review Results

- **Verdict:** Approve with open items.
- **AC satisfaction:** AC1–AC12 Done (live API verified; browser UI pending).

### Findings

**Critical**
- None.

**High**
- None.

**Medium**
- None in the new guest code.

**Low / Nitpicks**
- `GuestTeamDetails` displays successful contribution display names/amounts/times because the design shows a public fund history. No emails, phones, user IDs, order codes or payment links are exposed. If the product wants fewer details, remove the contribution list from the public endpoint.
- `Home` shows only the first two public venues to preserve the two-card design; the "Xem sân đối tác" link opens the full list.
- Existing latent issue observed while building the temporary fixture: `match_rooms.max_level` is `numeric(2,1)`, which rejects `10`, while `matches.repository.ts` `createRoom` sets `maxLevel: "10"`. Guest code accepts levels up to 9.9. This was not changed (outside guest scope).
- Legacy static auth-recovery screens (`ForgotPassword`, `ResetPassword`, `VerifyAccount`, `SignUpProfileSetup`) are still mocks and need a real email/OTP sender and token storage.

## Testing Results

### Unit / Build / Bundle Checks
- Backend `npm run lint`: Pass.
- Backend `npm test`: Pass, 132/132 tests (8 new public discovery tests).
- Backend `npm run build`: Pass.
- Backend `npx wrangler deploy --dry-run --env staging`: Pass.
- Frontend `npm run typecheck`: Pass.
- Frontend `npm run lint`: Pass.
- Frontend `npm run build`: Pass.
- `git diff --check`: no whitespace errors (only LF/CRLF warnings on Windows).

### API / Integration Checks (live, Docker stack)
| Endpoint | Method | Expected | Actual | Result |
|---|---|---|---|---|
| `/public/teams` | GET | 200 `{teams:[]}` with no fixture | 200 `{teams:[]}` | Pass |
| `/public/sos` | GET | 200 `{requests:[]}` with no fixture | 200 `{requests:[]}` | Pass |
| `/public/teams?sport=TENNIS` | GET | 400 `Invalid query` | 400 `Invalid query` | Pass |
| `/public/teams/not-a-uuid` | GET | 400 `Invalid id` | 400 `Invalid id` | Pass |
| `/public/teams/<random-uuid>` | GET | 404 `Team not found` | 404 `Team not found` | Pass |
| `/api/public/teams` via frontend proxy | GET | 200 | 200 | Pass |

Live fixture checks (temporary venue, court, slot, booking, open team, 3 participants, 2 paid deposits, 1 SOS request):
- `GET /public/teams` returned one team with `activePlayers: 3`, `maxPlayers: 8`, `depositAmount: 20000`, `courtPrice: 200000`, `hostName` from profile (empty for seeded account, mapped safely).
- `GET /public/teams?search=kiểm thử&sport=BADMINTON` returned the team; `?sport=FOOTBALL` returned `[]`.
- `GET /public/teams/<room>` returned the team with `collectedAmount: 40000`, 3 active members (2 `PAID`, 1 `HOLD`) and 2 successful deposit contributions; no email/phone/user ID/payment ID fields.
- `GET /public/sos` returned one request with `neededPlayers: 2`, `radiusKm: 5`, `matchRoomId`; `?sport=BADMINTON&radius=5` returned it; `?radius=2` returned `[]`.
- Cleanup verified: test venue = 0, test user = 0, test room = 0, test SOS = 0; `/public/teams` and `/public/sos` returned empty arrays again.
- Temporary fixture scripts were removed.
- UI pages were not viewed in a browser.

## Open Items / Follow-ups

- View the wired guest pages in a browser and click the main actions.
- Decide whether public team detail should keep showing successful contribution display names/amounts/times.
- Add a real email/OTP provider and token storage if password reset/account verification screens are required.
- Consider fixing the existing `match_rooms.max_level` numeric overflow in team creation (outside this task).
- Commit, push or deploy only when authorized.
