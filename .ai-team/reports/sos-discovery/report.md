# SOS discovery delivery

Status: Done (5/5 acceptance criteria implemented); branch `fix/player-nav-active-state` from `staging`.

## Changes

- `apps/backend/src/modules/public/public-discovery/public-discovery.schema.ts`: validates optional paired latitude/longitude, bounded to valid coordinates.
- `apps/backend/src/modules/public/public-discovery/public-discovery.routes.ts`: accepts the location query parameters on the existing public SOS endpoint.
- `apps/backend/src/modules/public/public-discovery/public-discovery.repository.ts`: computes venue distance, applies both selected and posting radii when coordinates are provided, and returns `distanceKm` (null otherwise). Open/visible/joinable and ordering checks remain in place.
- `apps/backend/test/public-discovery.test.mjs`: validates Node/Worker bad query handling, safe response mapping, and generated distance-filter SQL.
- `apps/frontend/src/lib/public-discovery-api.ts`: sends location filters and validates the nullable distance field.
- `apps/frontend/src/pages/public/FindUrgentPlayers.tsx`: replaces static cards with API results, user-initiated geolocation and server radius filtering, sport/time grouping, loading/empty/error states, real team participation links, and captain posting link.
- `acceptance-criteria.md`: agreed scope and acceptance conditions.

Prior uncommitted changes in `apps/frontend/src/ui/components/AppHeader/AppHeader.tsx` and `apps/frontend/src/pages/player/VenueBookingStatus.tsx` were preserved.

## Verification

- Backend `npm run lint`: pass.
- Backend `npm test`: 207 passed, 3 skipped (require isolated `TEST_DATABASE_URL`), 0 failed. Includes build.
- Backend `npx wrangler deploy --dry-run --env staging`: pass; no deploy.
- Frontend `npm run typecheck`, `npm run lint`, `npm run build`: pass.
- Local `GET /api/public/sos` and `GET /api/public/sos?lat=16.05&lng=108.22&radius=5`: HTTP 200.
- `git diff --check`: no whitespace errors (only Windows LF/CRLF conversion warnings).

## Review notes

- No critical/high code findings. Authenticated match participation is still handled by the existing `/xac-nhan-tham-gia-doi?matchId=...` flow; public SOS exposes no contact details.
- No browser GPS permission or populated SOS fixture was available for a live end-to-end card/join verification. The sample location request currently yields 0 matches. Venue records without coordinates cannot appear in GPS-filtered results; without GPS all eligible venues remain visible.
- Existing radius-only API callers retain the previous posted-radius filter. New coordinate-aware calls compare actual venue distance to both posted and selected radii.
- No migration, deploy, commit, merge, or push performed.
