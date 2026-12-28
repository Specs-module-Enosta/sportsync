# Free venue map

- Replaced Google Maps with Leaflet/OpenStreetMap tiles; no Google billing or map API key.
- Venue addresses are geocoded on create/update with public Nominatim and coordinates saved. Owners can correct a failed/imprecise match manually; approved venues without available slots remain visible. The public map can filter to venues with free slots today.
- Existing coordinate-less venues are backfilled one per public list request. Public geocoding is serialized at 1.1-second intervals per backend instance; shared public Nominatim and OSM tiles remain unsuitable for unbounded production traffic.
- Verification: frontend typecheck, ESLint, production build; backend lint and 142 tests passed. No real database migration or browser/production deployment performed.
