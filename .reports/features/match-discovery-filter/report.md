# Report: Find matches by sport and date

- **Type:** Feature
- **Scope:** Full-stack
- **Branch:** `feat/match-management`
- **Slug:** `match-discovery-filter`
- **Date:** `2026-12-27`
- **Status:** Partial (code complete; checks pass except one pre-existing unrelated migration test; UI not viewed in a browser)
- **Report path:** `.reports/features/match-discovery-filter/report.md`
- **Acceptance criteria:** `.reports/features/match-discovery-filter/acceptance-criteria.md`

## Summary

Added optional `sport` and `date` query filters to `GET /matches`. The date is a Vietnam calendar day (UTC+7) matched on `startsAt`. Strict query validation rejects unknown keys, repeated keys, unknown sports and invalid dates with 400 `{error:"Invalid query"}` before database access. The response keeps the old fields and adds sport, team, location, player count and play type/level fields. `ExploreTeams` on `/kham-pha-doi` now has sport chips, a date input (default today, min today), "Tất cả ngày" and "Xóa bộ lọc", and the open-match and SOS cards show the new fields. No route change, no schema migration.

## Acceptance Criteria

All 11 ACs are done in code; AC6–AC9 are not verified in a browser. See `acceptance-criteria.md`.

## Implementation Status

- **Overall:** Complete in code; live UI not viewed.
- **BE checks:** `npm run lint` pass; `npm run build` pass; `node --test test/matches.test.mjs test/admin-operations.test.mjs` pass (28/28); full `npm test` = 136/137.
- **Pre-existing failure:** `test/users-profile-baseline-migration.test.mjs` expects only `0000_baseline.sql` and `0001_team_details.sql`, but `0010`–`0012` also exist in the repo. Not caused by this change and not fixed here.
- **FE checks:** `npm run typecheck` pass; `npm run lint` pass; `npm run build` pass.
- **Deviations from plan:** None. The SOS section uses the same filtered list as the open-match list.
- **Not done:** No browser view of the new filter; no live database call test (no DB in the check environment).

## File Changes

| Repo | Status | File | Description |
|---|---|---|---|
| BE | M | `apps/backend/src/modules/matches/matches.schema.ts` | `openMatchesQuerySchema` with `sport` and Vietnam `date` |
| BE | M | `apps/backend/src/modules/matches/matches.repository.ts` | `openRooms` joins `sports`, adds filters and new response fields |
| BE | M | `apps/backend/src/modules/matches/matches.service.ts` | Converts `date` to Vietnam day range and passes the filter |
| BE | M | `apps/backend/src/modules/matches/matches.controller.ts` | Validates query keys/values and returns 400 on invalid input |
| BE | M | `apps/backend/docs/match-payment.md` | Documents new query and response fields |
| BE | M | `apps/backend/test/matches.test.mjs` | 3 new tests: schema, invalid query, repository filter/fields |
| FE | M | `apps/frontend/src/lib/matches-api.ts` | `OpenMatch` fields, `OpenMatchFilter`, `getOpenMatches(filter, signal)` |
| FE | M | `apps/frontend/src/pages/public/ExploreTeams.tsx` | Sport + date filter UI, reload logic, card fields, empty/reset states |
| Docs | A | `.reports/features/match-discovery-filter/*` | AC and report |
| Docs | A | `apps/backend/reports/tasks/2026-12-27-match-discovery-filter.md` | BE task report |
| Docs | A | `apps/frontend/reports/tasks/2026-12-27-match-discovery-filter.md` | FE task report |

## Review findings

No Critical or High findings. Low: the open matches query still has no dedicated index on `(sport_id, starts_at)`; acceptable now because the query is capped at 100 rows and no migration was requested. Low: `matches.schema.ts` imports `vietnamDay` from `public-venues.schema.ts`; fine while both modules stay in the same backend.
