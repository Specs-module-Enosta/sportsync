# Venue map with Google Maps API - Acceptance Criteria

Slug: `venue-map` · Branch: `feat/venue-map` (from `origin/develop`) · Scope: full-stack

## Requirement

Complete the venue map feature. Show the venues registered by venue owners on Google Maps so players and guests can find them.

## Acceptance criteria

1. **AC1 - Coordinates stored** (Given a venue owner registers or edits a venue, When the form submits, Then the venue stores an optional latitude/longitude pair in the `venues` table; a single coordinate without the other is rejected with 400).
2. **AC2 - Owner location picker** (Given the owner is on `/doi-tac/thong-tin-cum-san`, When they click the Google map or press "Định vị theo địa chỉ", Then the chosen point is shown and saved with the venue. Changing the address clears the old pin until the owner picks again).
3. **AC3 - Address fallback** (Given `GOOGLE_MAPS_API_KEY` is configured, When a venue is saved without coordinates, Then the backend tries Google Geocoding. Existing ACTIVE venues without coordinates are geocoded lazily and cached when the public list is requested).
4. **AC4 - Public API exposes coordinates** (Given a public venue list request, When eligible partner venues are returned, Then each venue includes `latitude` and `longitude` as numbers or null).
5. **AC5 - Real Google map** (Given `VITE_GOOGLE_MAPS_API_KEY` is configured, When a player or guest opens `/ban-do-san-da-nang` or `/ban-do-san-khach`, Then a Google map shows markers for the filtered partner venues with today's free slots. Clicking a marker selects the venue; "Xem trên bản đồ" pans to the venue and opens its info window).
6. **AC6 - Graceful fallback** (Given the Google Maps key is missing or the script fails, When the map page loads, Then a clear Vietnamese status message replaces the map and the list still works).
7. **AC7 - No invented endpoints/data** (The map uses only existing `/public/venues` data; no mock locations are shown).

## Non-goals

- Showing non-partner venues from Google Places search.
- Admin map screens.

## Risks / follow-ups

- Google Maps keys must be provisioned by the user and applied to the database migration `0014_venue_coordinates.sql`; this task did not run `db:migrate`.
- Browser geocoding (owner picker) needs the Geocoding API enabled on the frontend key.
