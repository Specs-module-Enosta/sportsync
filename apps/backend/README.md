# Sportsync Backend

See [match payment and booking API](docs/match-payment.md) for the match lifecycle, PayOS configuration, migration safeguards, and Worker cron.

HTTP API for Sportsync, built with Node.js 24, TypeScript, [Hono](https://hono.dev), [Drizzle ORM](https://orm.drizzle.team) and Neon PostgreSQL. One shared Hono app serves both the Cloudflare Worker and the Node.js server.

## Requirements

- Node.js 24 or later
- A Neon PostgreSQL database (use a development branch for local work, never production)

## Getting started

```sh
npm ci
cp .env.example .env    # then fill in the values
npm run db:migrate
npm run db:seed         # optional: 3 dev accounts (PLAYER, VENUE_OWNER, ADMIN)
npm run dev:node
```

The Node server listens on `http://localhost:3000` and binds `0.0.0.0`.

To test the Cloudflare Worker locally against the development Neon database, fill in `DATABASE_URL`, `CORS_ALLOWED_ORIGIN` and `AUTH_SECRET` in the ignored `.dev.vars.staging` file, then run `npx wrangler dev --env staging` from this directory. Check `/health/ready` on the local Wrangler URL to verify the connection. Node and Docker also read these values from their own environment, so supply them separately.

For a single-command Docker development stack, run `docker compose up --build -d` from the monorepo root. The backend runs `npm run dev:docker` (`tsx watch`) with bind-mounted source, so TypeScript edits restart it without rebuilding. Access its health endpoint through the frontend Vite proxy at `http://127.0.0.1:5173/api/health`, or directly at `http://127.0.0.1:8080/health`. The dev stack replaces the old local containers; the production Dockerfile is separate from this dev stack. The backend service in `compose.yaml` reads `apps/backend/.env` and sets `CORS_ALLOWED_ORIGIN` to `http://127.0.0.1:5173`.

`npm run dev:node` runs `tsx watch --env-file=.env src/server.ts`, so it loads `.env`. `npm start` and `npm run dev` read `process.env` and do not load `.env` automatically. `drizzle.config.ts` loads `.env` when present; CI can run `db:migrate` with `DATABASE_URL` supplied as an environment secret.

### Player profile migration baseline

The journaled `0007_users_profile_baseline.sql` adds `users.display_name`, `users.bio`, and `users.ready_to_play` with the defaults and `NOT NULL` constraints defined in `src/db/schema/users.ts`. The earlier `0004_loose_titania.sql` contains the same additions but is **not** in the current migration journal. `0007` uses `ADD COLUMN IF NOT EXISTS` so a database that already received that orphan migration can advance without a duplicate-column error; the `0007` snapshot includes only these three columns relative to `0006`.

Before applying migrations to a **confirmed non-production target**, inspect its `drizzle.__drizzle_migrations` history and the actual `public.users` column types/defaults/constraints. `IF NOT EXISTS` does **not** repair existing columns with different definitions or reconcile divergent migration hashes/history. Do not edit migration history, reapply the orphan file, or assume that the migration has been run. The `0005` guest booking and `0006` revenue reconciliation migrations must also be reviewed in their journal order before application.

### Environment variables

| Name | Required | Description |
|---|---|---|
| `DATABASE_URL` | For `/health/ready` and database-backed user routes, including `/users/me/profile` | Neon connection string; when missing, those endpoints return 503 (`Database not configured` or `database: "not_configured"`) |
| `CORS_ALLOWED_ORIGIN` | For cross-origin browser clients | Exact single origin allowed by CORS (for example `http://127.0.0.1:5173`); disallowed or missing origins get no CORS headers and preflight `OPTIONS` returns 403 |
| `AUTH_SECRET` | For auth, password recovery, `/users/:id`, and `/users/me/profile` | At least 32 random characters used to sign session cookies and hash reset OTPs; missing or short values return 503 |
| `RESEND_API_KEY` | For password recovery | Resend API key; keep it private and configure it in the backend runtime only |
| `EMAIL_FROM` | For password recovery | Sender identity accepted by Resend, e.g. `SportSync <no-reply@verified-domain.example>` |
| `PORT` | No | Node server port, default `3000`; must be an integer 1–65535 or startup throws. Ignored by the Worker |

Never commit `.env` or real credentials (`.env*` is ignored except `.env.example`).

## API

| Method | Path | Description | Success | Errors |
|---|---|---|---|---|
| GET | `/health` | Liveness check | 200 `{ "status": "ok", "service": "sportsync-backend" }` | |
| GET | `/health/ready` | Database connectivity check (`SELECT 1`) | 200 `{ "status": "ok", "database": "connected" }` | 503 (`not_configured` / `unreachable`) |
| GET | `/public/venues` | Public partner venue discovery; no session required | 200 `{ "date": "YYYY-MM-DD", "venues": PublicVenue[] }` | 400 invalid query, 503 database not configured |
| GET | `/public/venues/:id?date=YYYY-MM-DD` | Public active venue detail with free future slots | 200 `{ "date": "YYYY-MM-DD", "venue": { ... , "slots": [...] } }` | 400 invalid id/date/query or past date, 404 inactive/missing venue, 503 database not configured |
| GET | `/public/teams` | Public open-team discovery; no session required | 200 `{ "teams": PublicTeam[] }` | 400 invalid query, 503 database not configured |
| GET | `/public/teams/:id` | Public open-team detail with active members and successful contributions | 200 `{ "team": PublicTeamDetail }` | 400 invalid id/query, 404 team not public/missing, 503 database not configured |
| GET | `/public/sos` | Public open SOS requests for visible open teams; no session required | 200 `{ "requests": PublicSos[] }` | 400 invalid query, 503 database not configured |
| POST | `/users/signUp` | Register with JSON `{ "email", "password" }` and set a session cookie | 201 `{ "user": { ... } }` | 400 validation, 409 email exists, 503 auth/database not configured |
| POST | `/users/signIn` | Sign in with JSON `{ "email", "password" }` and set a session cookie | 200 `{ "user": { ... } }` | 400 validation, 401 invalid credentials, 503 auth/database not configured |
| POST | `/users/forgotPassword` | Request a password-reset OTP with `{ "email" }`; response does not reveal whether the account exists | 200 `{ "message": "..." }` (including resend cooldown or mail-delivery failure) | 400 invalid email, 503 configuration/database |
| POST | `/users/resetPassword` | Reset using `{ "email", "code", "newPassword" }`; consumes OTP once and revokes older sessions | 200 `{ "message": "..." }` | 400 invalid/expired code or invalid password, 503 auth/database not configured |
| POST | `/users/signOut` | Clear the session cookie | 200 `{ "message": "Signed out" }` | |
| GET | `/users/:id` | Get a user by UUID; requires a signed session cookie | 200 `{ "id": "...", "reputation_score": 85 }` | 400 invalid id, 401 unauthenticated, 403 forbidden, 404 not found, 503 auth/database not configured |
| GET | `/users/me/profile` | Read the signed-in player's editable profile | 200 `{ "profile": { "displayName": "", "bio": "", "readyToPlay": false } }` | 401 unauthenticated, 403 non-player, 503 auth/database not configured |
| PATCH | `/users/me/profile` | Replace all three editable profile fields (JSON body) | 200 `{ "profile": { "displayName": "...", "bio": "...", "readyToPlay": true } }` | 400 invalid JSON/body, 401 unauthenticated, 403 non-player/untrusted origin, 503 auth/database not configured |
| POST | `/courts/venues` | Venue owner registers their own venue | 201 `{ "data": OwnerVenue }` | 400, 401, 403, 503 |
| GET | `/courts/venues` | Venue owner's venues, including pending | 200 `{ "data": OwnerVenue[] }` | 401, 403, 503 |
| PATCH | `/courts/venues/:venueId` | Venue owner edits identity fields; approved venues return to review | 200 `{ "data": OwnerVenue }` | 400, 401, 403, 404, 503 |
| GET | `/admin/venues?status=PENDING_REVIEW` | Admin review queue, with owner email | 200 `{ "venues": AdminVenue[] }` | 400, 401, 403, 503 |
| POST | `/admin/venues/:venueId/decision` | Admin approves/rejects pending venue | 200 `{ "venue": OwnerVenue }` | 400, 401, 403, 404, 409, 503 |
| POST | `/bookings/guest` | Venue owner creates a confirmed direct booking for a guest on one of their active, future slots | 201 `{ "booking": GuestBooking }` | 400 validation, 401, 403 role/untrusted origin, 404 slot missing/not owned, 409 inactive venue/court, started slot, invalid price or slot already booked, 503 |
| POST | `/bookings/direct` | PLAYER books an available future court slot immediately, without online payment | 201 `{ "booking": DirectBooking }` | 400 validation, 401 signed session required, 403 role/untrusted origin, 404 missing slot, 409 unavailable/invalid price/already booked, 503 configuration |
| GET | `/revenue/overview?venueId=<uuid>&month=YYYY-MM` | Venue owner; own venue only | — | 200 `{ "venue": OwnerVenue, "month": "YYYY-MM", "periods": Period[], "history": Statement[] }` | 400 invalid query, 401, 403 role, 404 venue missing/not owned, 503 |
| POST | `/revenue/statements/:id/confirm` | Venue owner; own venue only | `{ "note"?: string }` (empty body allowed) | 200 `{ "statement": Statement }` (`CONFIRMED`) | 400, 401, 403, 404, 409 not pending/under review, 503 |
| POST | `/revenue/statements/:id/dispute` | Venue owner; own venue only | `{ "reason": string }` (1–500 characters) | 200 `{ "statement": Statement }` (`DISPUTED`) | 400, 401, 403, 404, 409 not pending/under review, 503 |
| GET | `/admin/revenue/statements?status=` | Admin | — | 200 `{ "statements": AdminStatement[] }` | 400 invalid query/status, 401, 403, 503 |
| POST | `/admin/revenue/statements/:id/resolve` | Admin | `{ "action": "CONFIRM" \| "RETURN", "note"?: string }` | 200 `{ "statement": Statement }` | 400 validation (including `RETURN` without note), 401, 403, 404, 409 not under review, 503 |

All error responses are JSON `{ "error": "..." }`. Unknown routes return 404 `{ "error": "Not found" }`, and unexpected errors return 500 `{ "error": "Internal server error" }`. `POST /users` is not exposed.

### Public partner venue discovery

`GET /public/venues` is an unauthenticated, read-only listing of venues with currently available slots. Optional query fields are `search` (trimmed, max 100; literal case-insensitive substring of venue name or address), `sport` (`BADMINTON`, `PICKLEBALL`, `FOOTBALL`), `area` (trimmed, max 120; literal case-insensitive substring of `areaName`), `date` (`YYYY-MM-DD`, defaults to today's date in Vietnam), `from` and `to` (`HH:MM`, 24-hour local time). Either time bound may be supplied alone; when both are supplied `from` must be earlier than `to`. Unknown or repeated query fields, invalid dates/times and invalid ranges return 400 `{ "error": "Invalid query" }`.

The response is `{ "date": "YYYY-MM-DD", "venues": [{ "id", "name", "address", "areaName", "city", "courtCount", "availableSlotCount", "minPrice", "sports": [{ "code", "name" }] }] }`. Counts and minimum VND price include only matching slots and courts; `sports` lists only active sports represented by matching courts. The query includes only `ACTIVE` venues and courts, active supported sports, positive whole-number VND slot prices, and slots whose start falls within the selected Vietnam calendar day **and is later than the current instant**. It excludes slots with a `PENDING_APPROVAL`, `APPROVED` or `CONFIRMED` booking. `from` requires the slot to start at or after that local time; `to` requires it to end at or before that local time. Dates use fixed UTC+07:00 bounds (no daylight saving time). Venues without eligible slots are omitted. Results are ordered by name (then ID) and limited to 100 venues after aggregation; counts are not truncated to 100 slots.

Only public venue identity, availability summaries and sport labels are returned; owner details, guest contact data and booking records are not exposed. Availability may change after reading this listing. This endpoint does **not** create bookings, reserve slots or initiate payment.

`GET /public/venues/:id?date=YYYY-MM-DD` requires exactly one valid Vietnam calendar date (today or later), no other query keys, and a UUID path ID. It returns an `ACTIVE` venue even when it has no free slots:
`{ "date": "YYYY-MM-DD", "venue": { "id": "uuid", "name": "...", "address": "...", "areaName": "...", "city": "...", "slots": [{ "id": "uuid", "courtId": "uuid", "courtName": "...", "sportCode": "BADMINTON", "sportName": "Badminton", "startsAt": "2028-01-01T01:00:00.000Z", "endsAt": "2028-01-01T02:00:00.000Z", "price": 120000 }] } }`.
Timestamps are UTC ISO strings; price is integer VND. Slots use the same active venue/court/supported sport, positive whole-price, future-start and active-booking exclusions as the discovery listing; the date is interpreted in UTC+07:00. Missing/inactive venue returns 404. Availability is informational until booking succeeds.

`GET /public/teams` is an unauthenticated read-only listing of open teams. Optional query fields are `search` (trimmed, max 100; literal case-insensitive substring of sport, venue, area, city or court name) and `sport` (`BADMINTON`, `PICKLEBALL`, `FOOTBALL`). Unknown or repeated query fields return 400. It returns up to 100 `OPEN`, not hidden, future-cutoff teams at active venues/courts with active supported sports and free places, ordered by start time. `GET /public/teams/:id` uses the same visibility rules (including full teams before cutoff) and returns the public team, the host display name, active members (display name, payment status, host flag), successful deposit contributions (display name, amount, paid time) and `collectedAmount`. Non-public or missing teams return 404. `GET /public/sos` lists up to 100 `OPEN` SOS requests for visible open teams with free places; optional `sport` and `radius` (`2`, `5`, `10`) filters use the same rules. Public team and SOS responses never include user IDs, emails, phones, payment order codes, checkout links or internal booking data.

`POST /bookings/direct` accepts only `{ "courtSlotId": "uuid" }`, requires an active signed `PLAYER` session and trusted `Origin`, and returns 201 `{ "booking": { "id": "uuid", "courtSlotId": "uuid", "bookingType": "DIRECT", "status": "CONFIRMED", "startsAt": "UTC ISO", "endsAt": "UTC ISO", "venueId": "uuid", "venueName": "...", "courtId": "uuid", "courtName": "...", "totalPrice": "120000.00", "paymentStatus": "UNCOLLECTED", "paymentMethod": null } }`. `CONFIRMED` means the court reservation is immediate, **not** that any money was paid. No PayOS order, payment link, wallet charge or payment-provider record is created. The authenticated player is stored as `bookedByUserId`; the server snapshots the current slot price and writes no guest identity or match room. The slot is locked during validation/insertion and the existing active-slot unique index rejects concurrent MATCH/GUEST/DIRECT bookings with 409. A retry after success is a conflict, not an idempotent replay. The owner-facing `GET /bookings` includes DIRECT rows (with null guest and payment method fields); this flow has no player booking history or cancellation endpoint yet. Target databases must have the existing journaled `0005_guest_booking_details.sql` columns before using this endpoint; no new migration is required.

### Venue registration and review

An active `VENUE_OWNER` session may `POST /courts/venues` with exactly `{ "name": string, "address": string, "areaName": string, "city": string }` (trimmed nonempty strings; maxima 120/500/120/120 characters). The authenticated user becomes the owner and the venue starts `PENDING_REVIEW`; client-supplied owner/status fields are rejected. `OwnerVenue` contains exactly `{ id, name, address, areaName, city, status, createdAt }` (`createdAt` is an ISO timestamp). Owner GET returns `{ data: OwnerVenue[] }`. Owners can set up courts, pricing and availability while review is pending, but pending/inactive venues or inactive courts have no match-facing available slots, and match creation checks statuses again before booking.

An active `ADMIN` session may `GET /admin/venues?status=PENDING_REVIEW`, returning `{ venues: [{ id, name, address, areaName, city, status, createdAt, ownerEmail }] }`; status also accepts `ACTIVE` and `INACTIVE`, and omitted status defaults to `PENDING_REVIEW`. `POST /admin/venues/:venueId/decision` takes `{ "decision": "APPROVED" | "REJECTED", "reason"?: string }`. A nonblank reason is mandatory for rejection. Only `PENDING_REVIEW` can transition: `APPROVED` → `ACTIVE`, `REJECTED` → `INACTIVE`; a second/stale decision returns 409, missing ID 404. Response is `{ venue: OwnerVenue }` without owner email. Rejection reasons are validated but **not retained** (there is no reason column); document/audit retention requires a separate product/schema decision. No contact documents are stored or returned.

An owner PATCH accepts only one or more of `name`, `address`, `areaName`, `city`; a status field is rejected rather than silently ignored. Editing an `ACTIVE` or rejected `INACTIVE` venue atomically returns it to `PENDING_REVIEW` on the next owner edit, hiding its unbooked slots until another admin approval without deleting slots or existing bookings. This lets an owner correct a rejected registration and resubmit it for review. A venue changed back to review keeps its existing bookings; no client can select the review status itself. All writes require a trusted `Origin` (the API's origin or configured `CORS_ALLOWED_ORIGIN`) as well as authentication; invalid input/JSON returns 400, unauthenticated 401, wrong role/untrusted origin 403, missing DB/auth configuration 503. Authorization is enforced by the API, not CORS alone.

### Guest booking by venue owner

`GET /bookings` returns the signed-in `VENUE_OWNER`'s bookings at owned venues, including match bookings (`bookingType: "MATCH"`), guest bookings (`bookingType: "GUEST"`, `matchId: null`) and player direct bookings (`bookingType: "DIRECT"`, `matchId: null`, `paymentStatus: "UNCOLLECTED"`, `paymentMethod: null`). A direct row is a confirmed reservation, **not** a confirmed payment. Rows include `id`, `bookingType`, `matchId`, `status`, `startsAt`, `endsAt`, `venueName`, `courtName`, `totalPrice`, plus nullable `guestName`, `guestPhone`, `note`, `paymentMethod` and `paymentStatus`.

An active `VENUE_OWNER` may `POST /bookings/guest` with exactly `{ "courtSlotId": uuid, "guestName": string, "guestPhone": string, "note"?: string, "paymentMethod": "CASH" | "BANK_TRANSFER", "paymentStatus": "UNCOLLECTED" | "COLLECTED" }`. `guestName` is trimmed to 2–120 characters, `guestPhone` must match a 10-digit Vietnamese mobile number (`03`, `05`, `07`, `08` or `09` followed by 8 digits), and `note` is optional up to 500 characters. Unknown fields, client-supplied status/bookingType and invalid values return 400. The server locks the slot row, requires the slot to belong to one of the actor's venues, requires the venue and court to be `ACTIVE`, requires a future slot with a positive price, then inserts a `GUEST` booking with status `CONFIRMED`, `depositAmount: "0"` and no match room. Missing or foreign slots return 404; inactive venue/court, started slots, invalid prices and slots already booked (including concurrent conflicts) return 409. Payment method/status are manual records only: the API never charges, captures or refunds money for guest bookings and does not create payment links or wallet entries. Guest bookings require migration `0005_guest_booking_details.sql` to be applied to the target database before these fields can be read or written; no guest booking sample data is seeded.

### Revenue reconciliation (venue half-month statements)

`GET /revenue/overview` supports only the signed-in `VENUE_OWNER` and only venues owned by that account (missing or foreign venue IDs return 404). `month` must be `YYYY-MM` (2000–2099); `venueId` must be a UUID; unknown query fields, empty status values and non-object bodies return 400. Revenue counts only `MATCH` bookings in `CONFIRMED` status (`bookingType = "MATCH"`, `status = "CONFIRMED"`) whose slot `startsAt` falls in the period; `GUEST` bookings, deposits, pending/rejected/cancelled bookings and all other statuses are excluded. Periods are half-months in `Asia/Ho_Chi_Minh`: `H1` is day 1 00:00 to day 16 00:00 and `H2` is day 16 00:00 to the first day of the next month 00:00. Only ended periods (`periodEnd <= now`) are eligible for a statement.

Statements are created lazily when an owner opens an overview for a month: for each ended period with at least one eligible booking and no statement yet, the server snapshots `bookingCount`, `courtRevenue`, `serviceFeeRateBps` (`500` = 5%), `serviceFee` (rounded to the nearest VND: `Math.round(courtRevenue * 500 / 10000)`) and `reconciliationAmount` (`courtRevenue - serviceFee`) with status `PENDING_PARTNER_CONFIRMATION`. A unique index on `(venue_id, period_key)` plus `ON CONFLICT DO NOTHING` keeps existing snapshots immutable; later booking changes never rewrite them. A period with no eligible booking has `statement: null` and no row is stored. `periods` always contains both half-month entries of the selected month with `{ periodKey, code, periodStart, periodEnd, ended, statement }`; `code` has the form `DS-MMYY-01` (`H1`) or `DS-MMYY-02` (`H2`). `history` returns up to 24 recent statements for the venue, newest period first.

Partner transitions lock the statement row (`SELECT ... FOR UPDATE`) and verify ownership inside the transaction. Only `PENDING_PARTNER_CONFIRMATION` can be confirmed or disputed: confirming sets `CONFIRMED`, stores the optional `partnerNote` and actor/timestamp; disputing sets `DISPUTED`, stores the mandatory `disputeReason` (1–500 trimmed characters), clears the confirmation note and records actor/timestamp. Both transitions clear any previous operations resolution fields (`resolution`, `resolutionNote`, `resolvedAt`, `resolvedByUserId`) so a statement returned by operations does not keep stale resolution data after the owner acts again. Any other status returns 409 and modifies nothing. Disputing or confirming does **not** record that money was paid; there is no payment-recording endpoint for statements.

Admins list statements with venue name, area/city and owner email, disputed first then newest period. `POST /admin/revenue/statements/:id/resolve` only accepts `DISPUTED` statements: `CONFIRM` sets `CONFIRMED` with resolution `CONFIRMED`; `RETURN` requires a nonblank note and returns the statement to `PENDING_PARTNER_CONFIRMATION` with resolution `RETURNED`. Admin resolution records `resolutionNote`, `resolvedAt`, `resolvedByUserId` and never edits the frozen amounts (`courtRevenue`, `serviceFee`, `reconciliationAmount`, `bookingCount`). `RETURN` without a nonblank note is rejected with 400 (both request validation and the repository guard); wrong status returns 409. Missing statements return 404; wrong roles return 403. All write endpoints (`confirm`, `dispute`, `resolve`) require a trusted `Origin`. Revenue endpoints require migration `0006_revenue_reconciliation.sql` in the target database; no statement sample data is seeded.

### Authentication

- `POST /users/signUp` validates the email (valid address, max 255 characters, normalized to lowercase) and password (8–72 bytes), hashes the password with bcrypt, creates an account with role `PLAYER` and status `Active`, sets the signed `sportsync_session` cookie, and returns the user without `password_hash`. A duplicate email returns 409 `{ "error": "Email already exists" }`.
- `POST /users/signIn` accepts the same fields, verifies the bcrypt password hash for an account whose status is `Active`, sets the signed cookie, and returns the user without `password_hash`. Wrong credentials or inactive accounts return 401 `{ "error": "Invalid email or password" }`.
- `POST /users/signOut` is idempotent and clears the `sportsync_session` cookie. It does not require `AUTH_SECRET`, so it also succeeds when authentication is not configured. Sessions are signed cookies (7-day expiry) carrying the account's auth version; password reset increments that version to revoke older sessions.
- `POST /users/forgotPassword` responds with the same generic message whether an eligible account exists or not, including during the one-minute resend cooldown and on mail-delivery failure, to avoid revealing account existence. For active or `RESET_REQUIRED` accounts it stores an HMAC hash of a random six-digit OTP, sends it through Resend, and expires it after 10 minutes. A delivery failure rolls back the replacement so the prior code remains usable; a generic error is logged server-side.
- `POST /users/resetPassword` validates the OTP in a transaction, allows at most five attempts, consumes it once, hashes the new password, activates `RESET_REQUIRED` legacy accounts, and increments `users.auth_version` in the same transaction. This invalidates existing signed sessions. Recovery requires migration `0015_slim_slyde.sql`; never run `npm run db:migrate` against an unconfirmed database.
- The cookie is `httpOnly`, `path=/`, and uses `SameSite=None; Secure` on HTTPS requests or `SameSite=Lax` on plain HTTP. Cross-origin browser clients must send credentials (`credentials: "include"`), and `CORS_ALLOWED_ORIGIN` must match their exact origin.
- `GET /users/:id` is protected by `requireAuth`: the signed cookie must be present, unexpired, and belong to an account with status `Active`. Only the account owner or an account with role `ADMIN` may read the record; other authenticated users get 403 `{ "error": "Forbidden" }`. The response contains only `id` and `reputation_score` (camelCase `reputationScore` is mapped to `reputation_score`), never `password_hash`.
- `GET` and `PATCH /users/me/profile` require the same active signed session and role `PLAYER`. PATCH also requires a trusted `Origin` (same origin as the API URL or exactly `CORS_ALLOWED_ORIGIN`), even for non-browser clients. Send JSON with exactly `{ "displayName": string, "bio": string, "readyToPlay": boolean }`: all fields are required; `displayName` is trimmed and must contain 1–80 characters after trimming; `bio` may be empty and has a 500-character maximum. Unknown fields (including role and sport assessment fields) are rejected with 400. The response contains only these three fields, not email, password hash, sports assessments, or other user data. Existing accounts start with `displayName: ""`, `bio: ""`, and `readyToPlay: false`; GET works before the first edit. Sports assessment is read-only and cannot be modified here. The defaults require migration `0004_loose_titania.sql` to be applied in the target environment before using these routes.
- Auth responses (`POST /users/signUp`, `POST /users/signIn`) return `{ "user": { id, email, phone, role, status, createdAt, reputationScore, reputationUpdatedAt, updatedAt } }` with camelCase field names; password hashes and auth-version counters are omitted.

### Other behavior

`GET /users/:id` validates the path parameter as a UUID with `z.uuid()`; an invalid UUID returns 400 `{ "error": "Invalid id" }`, and a missing user returns 404 `{ "error": "User not found" }`. CORS only adds headers when the request `Origin` equals `CORS_ALLOWED_ORIGIN` exactly; allowed preflight `OPTIONS` requests return 204, disallowed ones return 403, and every response carries `Vary: Origin`. When `DATABASE_URL` is not set, `/health/ready` reports `database: "not_configured"` and database-backed user routes return 503 `{ "error": "Database not configured" }`.

### Dev seed accounts

`npm run db:seed` runs three idempotent seeds in order: accounts (`db:seed:accounts`), sports (`db:seed:sports`) and demo venues/courts/slots (`db:seed:venues`). The account seed inserts or refreshes three dev accounts (upsert by email; existing seed rows get their password hash, role, display name, phone and `Active` status reset):

| Role | Email |
|---|---|
| `PLAYER` | `player@sportsync.dev` |
| `VENUE_OWNER` | `owner@sportsync.dev` |
| `ADMIN` | `admin@sportsync.dev` |

All use the development password `SportSync@123` (stored as a bcrypt hash with cost 12 in `password_hash`, same mechanism as `POST /users/signUp`, never plain text) and status `Active`, so they can sign in through `POST /users/signIn`. `deploy-backend` runs this seed after `db:migrate` in CI/CD, using the environment `DATABASE_URL` secret and without needing a `.env` file. Change these default passwords before using them on a public server.

The sport seed upserts the 3 supported sports (`FOOTBALL`, `PICKLEBALL`, `BADMINTON`). The venue seed creates 3 `ACTIVE` venues owned by `owner@sportsync.dev` (football, badminton, pickleball), their courts and hourly slots for the next 7 days at 17:00–20:00 (Asia/Ho_Chi_Minh), skipping slots that already exist.

## Project structure

```
src/
├── app.ts          # Shared Hono app: CORS middleware, health checks, /users routes, JSON 404/error handling
├── worker.ts       # Cloudflare Workers entry point (default export of app)
├── server.ts       # Node.js entry point (@hono/node-server; PORT validation, 0.0.0.0, graceful shutdown)
├── types.ts        # AppEnv bindings (DATABASE_URL, CORS_ALLOWED_ORIGIN, AUTH_SECRET) and authUser variable
├── db/
│   ├── client.ts   # withDb(): per-call Pool + Drizzle on drizzle-orm/neon-serverless
│   ├── schema/     # 23 tables split by domain + relations in index.ts
│   ├── seeds/      # accounts.ts, sports.ts, venues.ts: idempotent dev seeds
│   └── migrations/ # Drizzle-generated SQL + meta, committed to git
├── errors.ts       # AppError(status, message): framework-agnostic domain error mapped by the error handler
├── middlewares/
│   ├── auth.ts     # requireAuth: signed session cookie check + active user lookup via auth service
│   ├── cors.ts     # Strict single-origin CORS with credentials
│   └── error-handler.ts # HTTPException/AppError → { error }, unexpected errors → 500
└── modules/
    ├── users/      # routes → controller → service → repository, Zod input schemas
    ├── revenue/    # half-month revenue overview, partner confirm/dispute, admin dispute resolution
    └── auth/       # routes → controller → service → repository (signUp, signIn, signOut), Zod schemas, session cookie constants
test/app.test.mjs   # node:test tests against compiled dist/ (no database needed)
drizzle.config.ts   # Drizzle Kit config (PostgreSQL, src/db/schema/index.ts, src/db/migrations)
neon.ts             # Neon branch configuration (@neon/config/v1)
```

Request flow for both modules: `routes → controller → service → repository → database`. Controllers handle HTTP input validation (Zod), cookies and responses; services own authentication/authorization/business rules and throw `AppError(status, message)`, which `error-handler.ts` maps to `{ "error": message }` with the matching status (Hono `HTTPException` is also handled); repositories contain Drizzle queries only. `requireAuth` resolves the signed session through `auth.service.ts`. `withDb()` creates a pool/Drizzle client per call from `c.env.DATABASE_URL` and closes the pool when finished, so workers do not leak connections. Relative imports must use the `.js` extension (for example `./app.js`).

## Scripts

| Command | Description |
|---|---|
| `npm run dev:node` | Run from source with reload, loading `.env` (`tsx watch --env-file=.env src/server.ts`) |
| `npm run dev` | Build once, then `node --watch dist/server.js`; does not recompile `.ts` edits or load `.env` |
| `npm run dev:docker` | `tsx watch src/server.ts`, used by `Dockerfile.dev`; does not load `.env` |
| `npm run lint` | Type check (`tsc --noEmit`; no ESLint/Prettier in this package) |
| `npm test` | Build, then run `node --test test/*.test.mjs` (no database or network needed) |
| `npm run build` | Compile to `dist/` |
| `npm start` | Run the compiled server (`node dist/server.js`; build first) |
| `npm run db:generate` | Create a migration from `src/db/schema/index.ts` |
| `npm run db:migrate` | Apply migrations to `DATABASE_URL` |
| `npm run db:seed` | Run `db:seed:accounts`, `db:seed:sports`, `db:seed:venues` (loads `.env`, idempotent) |

Tests import compiled `../dist/*.js`, so build first (`npm run build`), then run a single test file with `node --test test/app.test.mjs` (add `--test-name-pattern="<pattern>"` to filter).

To change the database: edit the schema files under `src/db/schema/` (exported from `index.ts`), run `npm run db:generate`, review the generated SQL, then run `npm run db:migrate`.

## Docker

The production `Dockerfile` builds a multi-stage `node:24-alpine` image:

- Build stage installs all dependencies (`npm ci --foreground-scripts`) and runs `npm run build`.
- Runtime stage installs production dependencies only (`npm ci --omit=dev --foreground-scripts`), copies `dist/` from the build stage, runs as the non-root `node` user, exposes port `3000`, healthchecks `GET /health`, and starts `node dist/server.js`.

```sh
docker build -t sportsync-backend .
docker run --rm -p 3000:3000 -e DATABASE_URL=... -e CORS_ALLOWED_ORIGIN=... -e AUTH_SECRET=... sportsync-backend
```

`DATABASE_URL`, `CORS_ALLOWED_ORIGIN` and `AUTH_SECRET` are passed at runtime; `/health` and `POST /users/signOut` work without them, while `/health/ready` and database/auth routes return 503 until their required variables are configured.

`Dockerfile.dev` builds a development image (`npm ci --foreground-scripts`, `CMD ["npm", "run", "dev:docker"]`, exposes port `3000`). The monorepo-root `compose.yaml` bind-mounts this repository into `/app`, reads `apps/backend/.env`, and exposes the backend at `127.0.0.1:8080`; the frontend dev server is exposed at `127.0.0.1:5173`.

## CI/CD

`.github/workflows/ci.yml` runs on pull requests and pushes to `develop` and `staging`, plus `workflow_dispatch`: `npm ci` → `npm run lint` → `npm test` → `npm run build` → reject destructive migration SQL → run committed migrations against disposable PostgreSQL → `npx wrangler deploy --dry-run --env production|staging` (`production` for `develop` and PRs to `develop`, `staging` for `staging` and PRs to `staging`). After `backend-ci` passes on a push to `develop`/`staging`, the `deploy-backend` job applies committed Drizzle migrations to the target environment's `DATABASE_URL`, runs `npx wrangler deploy --env production|staging`, and smoke-tests `/health/ready`. It runs in GitHub Environment `production` (from `develop`) or `staging` (from `staging`), which need secrets `DATABASE_URL`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`; set an environment/repository variable `WORKER_URL` to override the smoke-test base URL and enable required reviewers on `production` if you want manual approval.

On pushes to `develop`/`staging`, and on manual dispatch with `publish_images` true, the workflow publishes `ghcr.io/specs-module-enosta/sportsync-monorepo-backend` only after backend CI passes (the frontend image is published analogously after frontend CI). `staging` (staging) pushes are tagged `staging`, `sha-<short SHA>`; `develop` (production) pushes are tagged `develop`, `latest`, `sha-<short SHA>`.

| Branch | Worker |
|---|---|
| `staging` | `sportsync-backend-staging` (staging) |
| `develop` | `sportsync-backend` (production) |

`wrangler.jsonc` maps those environments and deploys `dist/worker.js`; the Worker uses Fetch APIs and the Neon serverless driver (`@neondatabase/serverless` Pool via `drizzle-orm/neon-serverless`), so `nodejs_compat` is not required.

### Worker runtime secrets

Configure the Worker's runtime secrets once per environment from `apps/backend`:

```sh
npx wrangler secret put DATABASE_URL --env staging      # or --env production
npx wrangler secret put AUTH_SECRET --env staging
npx wrangler secret put PAYOS_CLIENT_ID --env staging
npx wrangler secret put PAYOS_API_KEY --env staging
npx wrangler secret put PAYOS_CHECKSUM_KEY --env staging
npx wrangler secret put FIREBASE_PROJECT_ID --env staging
npx wrangler secret put FIREBASE_CLIENT_EMAIL --env staging
npx wrangler secret put FIREBASE_PRIVATE_KEY --env staging
```

`CORS_ALLOWED_ORIGIN` is declared per environment in `wrangler.jsonc` (`https://sportsync-frontend-staging.vercel.app` for staging, `https://sportsync-frontend.vercel.app` for production) so every CI deploy keeps it; do not rely on `--var` at deploy time because `wrangler deploy` replaces non-secret vars with the config file.

Deployment applies committed Drizzle migrations with the environment's `DATABASE_URL` before deploying its Worker. Generate and review migration SQL before committing it. Configure `RESEND_API_KEY` as a Worker secret and `EMAIL_FROM` as a Worker variable in each environment that enables password recovery. Migration `0001_full_schema` retains legacy user rows, names and numeric IDs while assigning UUIDs; their passwords were never stored in the old schema, so they remain `RESET_REQUIRED` with non-loginable placeholder hashes until they verify their email and set a password through this recovery flow. Do not seed staging or production. A failed migration blocks deployment; inspect the database before retrying.
