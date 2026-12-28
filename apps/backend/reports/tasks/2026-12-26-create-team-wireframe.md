# 2026-12-26 — Create team wireframe (backend)

## Changes
- Added public endpoint `GET /public/sports` returning active sport payment config:
  `code`, `name`, `defaultDepositAmount`, `holdMinutes`, `cutoffMinutes`, `settlementTimeoutMinutes`.
- Changed sport seed `cutoffMinutes` to 120 for FOOTBALL, PICKLEBALL, BADMINTON.
- Added test `test/public-sports.test.mjs` (no session required, 503 without DB in Node and Worker).

## Verification
- `npm run lint` pass.
- `npm run build` pass.
- `node --test test/public-sports.test.mjs test/public-venues.test.mjs` pass (7/7).

## Notes
- Existing database rows need `npm run db:seed:sports` to get the 120-minute cutoff.
- Payment model is unchanged (deposit per member, captain top-up settlement after Cut Off).
