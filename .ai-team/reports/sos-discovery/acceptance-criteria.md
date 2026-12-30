# SOS discovery acceptance criteria

1. Given an open SOS for a visible, joinable team, when a visitor requests `GET /public/sos`, then the API returns real upcoming requests ordered by start time without private contact fields; closed/expired/full teams are excluded.
2. Given valid `lat`, `lng` and optional `radius` query parameters, when a visitor requests SOS, then the API returns only venues with coordinates inside both the viewer's selected radius (when supplied) and the SOS posting radius, and includes distance in kilometres. Invalid or incomplete coordinates return 400 in Node and Worker.
3. Given a player opens `/tim-nguoi-gap-sos`, when the API loads, then the page displays actual SOS data and usable sport/time filters, with loading, empty and retryable error states.
4. Given a player deliberately grants browser location access, when a radius is selected, then API filtering uses that position. Without location permission, no GPS claim, distance or radius filter is shown; an error leaves the unfiltered listing usable.
5. Given the player selects an SOS, when they open the team, then the route targets the real match/participation flow with its `matchId`, not placeholder team data; posting a SOS still uses the existing authenticated captain flow.

No schema migration or new dependency. Do not run a database migration, deploy, push, or merge.
