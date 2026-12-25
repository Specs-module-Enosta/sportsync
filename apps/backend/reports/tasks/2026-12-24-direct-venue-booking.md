# Direct player venue booking and public venue detail

## Request and outcome

Implemented public detail for an ACTIVE venue on a selected Vietnam calendar date and immediate, unpaid direct booking by an authenticated PLAYER. A direct booking is distinctly `DIRECT` (not `GUEST`), `CONFIRMED` (reservation only), and `UNCOLLECTED`; no provider payment record or charge is created.

## Repository and branch

- Repository: `Sportsync-backend`
- Branch: `feat/booking-direct-venue-flow` (provided by caller, based on local `develop`; no branch operation)
- No commit, merge, push, deploy, DB access or migration.

## Changed files

- `src/app.ts`: mounts the direct-booking routes alongside existing booking routes.
- `src/modules/direct-bookings/{direct-bookings.routes.ts,direct-bookings.schema.ts,direct-bookings.service.ts,direct-bookings.repository.ts}`: signed-session/trusted-origin protection, strict payload validation, PLAYER policy, transactional slot row lock and unique-conflict handling.
- `src/modules/public-venues/{public-venues.routes.ts,public-venues.schema.ts,public-venues.service.ts,public-venues.repository.ts}`: date/UUID validation and public venue identity/eligible free slot projection; excludes prices outside the supported integer-VND range.
- `test/direct-venue-booking.test.mjs`: mocked database unit tests, SQL predicate checks, Node and Worker request tests.
- `README.md`: endpoint contract, unpaid semantics and limitations.
- This report.

## API contract

- `GET /public/venues/:id?date=YYYY-MM-DD` → 200 `{date,venue:{id,name,address,areaName,city,slots:[{id,courtId,courtName,sportCode,sportName,startsAt,endsAt,price}]}}`. Date is required, today/future in UTC+07:00; starts/ends are UTC ISO strings; price is integer VND. Active venues with no eligible slots return `slots: []`. Errors: 400 invalid UUID/query/calendar or past date, 404 inactive/missing venue, 503 DB not configured.
- `POST /bookings/direct` with exactly `{courtSlotId}` → 201 `{booking:{id,courtSlotId,bookingType:"DIRECT",status:"CONFIRMED",startsAt,endsAt,venueId,venueName,courtId,courtName,totalPrice,paymentStatus:"UNCOLLECTED",paymentMethod:null}}`. `totalPrice` is the DB numeric snapshot string. Signed active PLAYER session and trusted Origin are required. Errors: 400 malformed/extra body data, 401 missing/invalid session, 403 wrong role/origin, 404 missing slot, 409 inactive/non-supported/started/invalid-price or already booked slot, 503 auth/DB configuration.

## Verification

- `npm run lint`: passed.
- `npm test`: passed (90/90 after owner-list regression coverage, includes build and Node/Worker checks). An earlier run had one failure because past-date validation ran after DB configuration; corrected route validation, then all tests passed.
- `git diff --check`: passed (only Git CRLF conversion warnings).
- `npx wrangler deploy --dry-run --env staging`: passed; no deployment.
- Read-only Neon test branch smoke (after integration): public detail for an existing ACTIVE venue returned 200 with 0 free slots; nonexistent venue 404, malformed ID 400, unsigned direct booking 401 in both Node and Worker. No booking was written. No connection string or credentials printed; database-level integration of booking transactions was not exercised.

## Limitations and follow-ups

- Existing `court_bookings` varchar booking type and nullable manual `payment_status` support `DIRECT` and `UNCOLLECTED` without a new migration, provided the already-journaled `0005_guest_booking_details.sql` is present in the target environment. No migration applied or target checked.
- Availability can change between listing and booking; slot locking plus existing partial unique index serializes conflicting reservations. Concurrent venue/court status changes and updates outside this booking transaction are not database-tested.
- No player booking-list, cancellation, payment collection or online payment endpoint is introduced. Repeating a successful request yields 409, not an idempotent replay.
- Follow-up verification: the existing owner `GET /bookings` projection is unchanged and returns stored `DIRECT` without rewriting it to GUEST/MATCH, with `matchId: null`, `paymentStatus: "UNCOLLECTED"` and `paymentMethod: null`; a regression test covers this. `CONFIRMED` remains reservation-only. No schema file was changed and no database migration was run; any future schema change requires separate explicit approval.
