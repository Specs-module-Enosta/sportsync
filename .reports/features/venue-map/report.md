# Venue map - Report

Status: **Done** (code complete; live map rendering was not viewed in a browser)

Branch: `feat/venue-map` (base `origin/develop` @ `8c042ec`)

## Summary

- Map provider is **OpenStreetMap + Leaflet** (free, no API key, no credit card). The earlier Google Maps provider was replaced on 2026-12-28 after the user asked for a free option.
- Added optional `latitude`/`longitude` to `venues` (additive migration `0014_venue_coordinates.sql`) and returned them from the public venue list (`GET /public/venues`).
- Backend geocodes addresses with the public Nominatim API when owners save a venue without coordinates, and lazily caches coordinates for existing ACTIVE venues during public list requests (max 10 per request, 1 request/second spacing).
- Owner venue form (`/doi-tac/thong-tin-cum-san`) has a Leaflet map picker with click-to-place and "Định vị theo địa chỉ".
- Player and guest map pages (`/ban-do-san-da-nang`, `/ban-do-san-khach`) show a Leaflet map with markers linked to the venue list.
- Seed venues now include Da Nang coordinates.

## AC completion

All acceptance criteria implemented in code. Live map interaction was not viewed in a browser.

## Review findings

- Critical: none.
- High: none.
- Medium: Nominatim is a public service with usage limits; lazy geocoding is capped and throttled. If traffic grows, self-host geocoding or switch provider.
- Low: map tiles need internet access; map attribution is shown by Leaflet.

## Verification

| Command | Result |
| --- | --- |
| `npm run lint` (backend, `tsc --noEmit`) | pass |
| `npm test` (backend) | pass, 141 / 141 tests |
| `npx wrangler deploy --dry-run --env staging` | pass |
| `npm run typecheck` (frontend) | pass |
| `npm run lint` (frontend) | pass |
| `npm run build` (frontend) | pass |

## Required user actions

1. Apply migration `0014_venue_coordinates.sql` with `npm run db:migrate` (not run here).
2. Open `/doi-tac/thong-tin-cum-san` to pick locations, then `/ban-do-san-khach` and `/ban-do-san-da-nang` to confirm the map.
