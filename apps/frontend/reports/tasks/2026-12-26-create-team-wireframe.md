# 2026-12-26 — Create team wireframe (frontend)

## Changes
- Added public sports config client (`src/lib/public-sports-api.ts`).
- Added finance helpers (`computeTeamFinance`, `formatVnd`, `formatDateDotTime`) in `create-team-draft.ts`.
- Step 2: shows read-only start/end and "Giữ chỗ tạm thời đến" (Cut Off) for partner slots; redirects to step 1 without step-1 data.
- Step 3: dynamic from draft and sport config; read-only deposit, 9-member style breakdown, captain top-up, equal share, rounding note, Cut Off and top-up deadlines; no free-text inputs.
- Step 4: full summary (team, venue, time, court price, fees, total, players/share, per-person share, captain portion, rounding rule, Cut Off/deadlines, partner hold status); no fallback slot/min-max flow; redirects to step 2/1 when draft is missing.
- Added `CreateTeamGuard` for `/tao-doi-*`; unauthenticated users go to `/dang-nhap?next=...`.
- Sign-in accepts `next` starting with `/tao-doi-`.
- ExploreTeams "Tạo đội" links point to step 1.

## Verification
- `npm run typecheck` pass.
- `npm run lint` pass.
- `npm run build` pass.
- Not verified in a running browser or with a live database.
