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

For a single-command Docker development stack, run `docker compose up --build -d` from the monorepo root. The backend runs `npm run dev:docker` (`tsx watch`) with bind-mounted source. Access health through `http://localhost:5173/api/health` or directly at `http://localhost:3000/health`. Compose reads the optional ignored `apps/backend/.env` and sets `CORS_ALLOWED_ORIGIN` to `http://localhost:5173`; supply development-only database and authentication credentials before testing protected routes.

`npm run dev:node` runs `tsx watch --env-file=.env src/server.ts`, so it loads `.env`. `npm start` and `npm run dev` read `process.env` and do not load `.env` automatically. `drizzle.config.ts` loads `.env` when present; CI can run `db:migrate` with `DATABASE_URL` supplied as an environment secret.

### Database migration baseline

`src/db/migrations/` contains one clean baseline, `0000_baseline.sql`, generated from `src/db/schema/index.ts` with matching `meta/0000_snapshot.json` and `meta/_journal.json`. It creates all 30 tables, indexes, foreign keys, check constraints and columns of the current schema (including `users.display_name`, `users.bio`, `users.ready_to_play` and the `match_rooms` location/team columns). New schema changes must be added as new migrations (`npm run db:generate`) after `0000_baseline`.

Databases created with the old migration history must be reset before applying this baseline. Do not drop or rewrite production data without a confirmed backup and an explicit reset plan.

### Environment variables

Venue cover image uploads use the backend-only `CLOUDINARY_URL` credential. Set it in the backend `.env` for local development and as a Cloudflare Worker secret (`wrangler secret put CLOUDINARY_URL --env staging` / `--env production`) for deployed environments. Owners can upload JPEG, PNG, or WebP images up to 5 MB; Cloudinary URLs are returned by public venue discovery and shown on venue cards.

| Name | Required | Description |
|---|---|---|
| `DATABASE_URL` | For `/health/ready` and database-backed user routes, including `/users/me/profile` | Neon connection string; when missing, those endpoints return 503 (`Database not configured` or `database: "not_configured"`) |
| `CORS_ALLOWED_ORIGIN` | For cross-origin browser clients | Exact single origin allowed by CORS (for example `http://localhost:5173`); disallowed or missing origins get no CORS headers and preflight `OPTIONS` returns 403 |
| `AUTH_SECRET` | For authentication and OTP recovery | At least 32 random characters used to sign JWTs and hash OTPs; missing or short values return 503 |
| `RESEND_API_KEY` | For signup and password recovery OTP | Backend-only Resend credential |
| `EMAIL_FROM` | For signup and password recovery OTP | Verified sender identity accepted by Resend |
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
| POST | `/users/sendSignUpOtp` | Request a signup code for `{ "email" }` | 200 `{ "message": "..." }` | 400 validation, 429 cooldown, 502 delivery, 503 configuration/database |
| POST | `/users/signUp` | Register with email, verification code, username, phone, password and role | 201 `{ "user": { ... }, "accessToken": "..." }` | 400 validation/code, 409 duplicate, 503 configuration/database |
| POST | `/users/signIn` | Sign in with identifier/email and password | 200 `{ "user": { ... }, "accessToken": "..." }` | 400 validation, 401 credentials, 503 configuration/database |
| POST | `/users/forgotPassword` | Request a reset code for `{ "email" }` | 200 generic response (also during cooldown or provider failure) | 400 validation, 503 configuration/database |
| POST | `/users/resetPassword` | Verify `{ "email", "code", "newPassword" }` and invalidate old sessions | 200 `{ "message": "..." }` | 400 validation/code, 503 configuration/database |
| POST | `/users/signOut` | Invalidate the authenticated session | 200 `{ "message": "Signed out" }` | 401 unauthenticated, 503 database/configuration |
| GET | `/users/:id` | Get a user by UUID; requires a signed session cookie | 200 `{ "id": "...", "reputation_score": 85 }` | 400 invalid id, 401 unauthenticated, 403 forbidden, 404 not found, 503 auth/database not configured |
| GET | `/users/me/profile` | Read the signed-in player's editable profile | 200 `{ "profile": { "displayName": "", "bio": "", "readyToPlay": false } }` | 401 unauthenticated, 403 non-player, 503 auth/database not configured |
| PATCH | `/users/me/profile` | Replace all three editable profile fields (JSON body) | 200 `{ "profile": { "displayName": "...", "bio": "...", "readyToPlay": true } }` | 400 invalid JSON/body, 401 unauthenticated, 403 non-player/untrusted origin, 503 auth/database not configured |
| POST | `/courts/venues` | Venue owner registers their own venue | 201 `{ "data": OwnerVenue }` | 400, 401, 403, 503 |
| GET | `/courts/venues` | Venue owner's venues, including pending | 200 `{ "data": OwnerVenue[] }` | 401, 403, 503 |
| PATCH | `/courts/venues/:venueId` | Venue owner edits identity fields; approved venues return to review | 200 `{ "data": OwnerVenue }` | 400, 401, 403, 404, 503 |
| GET | `/admin/venues?status=PENDING_REVIEW` | Admin review queue, with owner email | 200 `{ "venues": AdminVenue[] }` | 400, 401, 403, 503 |
| POST | `/admin/venues/:venueId/decision` | Admin approves/rejects pending venue | 200 `{ "venue": OwnerVenue }` | 400, 401, 403, 404, 409, 503 |
| POST | `/bookings/guest` | Venue owner creates a confirmed direct booking for a guest on one of their active, future slots | 201 `{ "booking": GuestBooking }` | 400 validation, 401, 403 role/untrusted origin, 404 slot missing/not owned, 409 inactive venue/court, started slot, invalid price or slot already booked, 503 |
| POST | `/bookings/direct` | PLAYER books an available future court slot immediately and pays from the wallet in the same transaction | 201 `{ "booking": DirectBooking }` | 400 validation, 401 signed session required, 402 insufficient wallet balance, 403 role/untrusted origin, 404 missing slot, 409 unavailable/invalid price/already booked/wallet unavailable, 503 configuration |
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

`POST /bookings/direct` accepts only `{ "courtSlotId": "uuid" }`, requires an active signed `PLAYER` session and trusted `Origin`, and returns 201 `{ "booking": { "id": "uuid", "courtSlotId": "uuid", "bookingType": "DIRECT", "status": "CONFIRMED", "startsAt": "UTC ISO", "endsAt": "UTC ISO", "venueId": "uuid", "venueName": "...", "courtId": "uuid", "courtName": "...", "totalPrice": "120000.00", "paymentStatus": "COLLECTED", "paymentMethod": "WALLET", "walletBalance": 380000 } }`. The server locks the slot, inserts the `DIRECT`/`CONFIRMED` booking, debits the signed-in player's personal wallet for the snapshotted slot price and writes a `BOOKING_PAYMENT` wallet transaction with `court_booking_id` in the same database transaction. An insufficient wallet balance returns 402 and rolls back the booking. The existing active-slot unique index and wallet balance guard reject concurrent bookings or double spending with 409. The owner-facing schedule (`GET /courts/owner`) marks the slot `BOOKED` from the same confirmed booking row, and the owner booking list shows `paymentMethod: "WALLET"` and `paymentStatus: "COLLECTED"`. Cancelling a wallet-paid direct booking before it starts credits the full amount back to the player's wallet with a `BOOKING_REFUND` transaction. A retry after success is a conflict, not an idempotent replay. No PayOS order or payment-provider record is created for this flow.

### Venue registration and review

An active `VENUE_OWNER` session may `POST /courts/venues` with exactly `{ "name": string, "address": string, "areaName": string, "city": string }` (trimmed nonempty strings; maxima 120/500/120/120 characters). The authenticated user becomes the owner and the venue starts `PENDING_REVIEW`; client-supplied owner/status fields are rejected. `OwnerVenue` contains exactly `{ id, name, address, areaName, city, status, createdAt }` (`createdAt` is an ISO timestamp). Owner GET returns `{ data: OwnerVenue[] }`. Owners can set up courts, pricing and availability while review is pending, but pending/inactive venues or inactive courts have no match-facing available slots, and match creation checks statuses again before booking.

An active `ADMIN` session may `GET /admin/venues?status=PENDING_REVIEW`, returning `{ venues: [{ id, name, address, areaName, city, status, createdAt, ownerEmail }] }`; status also accepts `ACTIVE` and `INACTIVE`, and omitted status defaults to `PENDING_REVIEW`. `POST /admin/venues/:venueId/decision` takes `{ "decision": "APPROVED" | "REJECTED", "reason"?: string }`. A nonblank reason is mandatory for rejection. Only `PENDING_REVIEW` can transition: `APPROVED` → `ACTIVE`, `REJECTED` → `INACTIVE`; a second/stale decision returns 409, missing ID 404. Response is `{ venue: OwnerVenue }` without owner email. Rejection reasons are validated but **not retained** (there is no reason column); document/audit retention requires a separate product/schema decision. No contact documents are stored or returned.

An owner PATCH accepts only one or more of `name`, `address`, `areaName`, `city`; a status field is rejected rather than silently ignored. Editing an `ACTIVE` or rejected `INACTIVE` venue atomically returns it to `PENDING_REVIEW` on the next owner edit, hiding its unbooked slots until another admin approval without deleting slots or existing bookings. This lets an owner correct a rejected registration and resubmit it for review. A venue changed back to review keeps its existing bookings; no client can select the review status itself. All writes require a trusted `Origin` (the API's origin or configured `CORS_ALLOWED_ORIGIN`) as well as authentication; invalid input/JSON returns 400, unauthenticated 401, wrong role/untrusted origin 403, missing DB/auth configuration 503. Authorization is enforced by the API, not CORS alone.

### Guest booking by venue owner

`GET /bookings` returns the signed-in `VENUE_OWNER`'s bookings at owned venues, including match bookings (`bookingType: "MATCH"`), guest bookings (`bookingType: "GUEST"`, `matchId: null`) and player direct bookings (`bookingType: "DIRECT"`, `matchId: null`, paid by wallet with `paymentStatus: "COLLECTED"`, `paymentMethod: "WALLET"`; legacy unpaid direct rows remain `UNCOLLECTED`). Direct rows include `id`, `bookingType`, `matchId`, `status`, `startsAt`, `endsAt`, `venueName`, `courtName`, `totalPrice`, plus nullable `guestName`, `guestPhone`, `note`, `paymentMethod` and `paymentStatus`.

An active `VENUE_OWNER` may `POST /bookings/guest` with exactly `{ "courtSlotId": uuid, "guestName": string, "guestPhone": string, "note"?: string, "paymentMethod": "CASH" | "BANK_TRANSFER", "paymentStatus": "UNCOLLECTED" | "COLLECTED" }`. `guestName` is trimmed to 2–120 characters, `guestPhone` must match a 10-digit Vietnamese mobile number (`03`, `05`, `07`, `08` or `09` followed by 8 digits), and `note` is optional up to 500 characters. Unknown fields, client-supplied status/bookingType and invalid values return 400. The server locks the slot row, requires the slot to belong to one of the actor's venues, requires the venue and court to be `ACTIVE`, requires a future slot with a positive price, then inserts a `GUEST` booking with status `CONFIRMED`, `depositAmount: "0"` and no match room. Missing or foreign slots return 404; inactive venue/court, started slots, invalid prices and slots already booked (including concurrent conflicts) return 409. Payment method/status are manual records only: the API never charges, captures or refunds money for guest bookings and does not create payment links or wallet entries. These columns are part of `0000_baseline.sql`; no guest booking sample data is seeded.

### Revenue reconciliation (venue half-month statements)

`GET /revenue/overview` supports only the signed-in `VENUE_OWNER` and only venues owned by that account (missing or foreign venue IDs return 404). `month` must be `YYYY-MM` (2000–2099); `venueId` must be a UUID; unknown query fields, empty status values and non-object bodies return 400. Revenue counts only `MATCH` bookings in `CONFIRMED` status (`bookingType = "MATCH"`, `status = "CONFIRMED"`) whose slot `startsAt` falls in the period; `GUEST` bookings, deposits, pending/rejected/cancelled bookings and all other statuses are excluded. Periods are half-months in `Asia/Ho_Chi_Minh`: `H1` is day 1 00:00 to day 16 00:00 and `H2` is day 16 00:00 to the first day of the next month 00:00. Only ended periods (`periodEnd <= now`) are eligible for a statement.

Statements are created lazily when an owner opens an overview for a month: for each ended period with at least one eligible booking and no statement yet, the server snapshots `bookingCount`, `courtRevenue`, `serviceFeeRateBps` (`500` = 5%), `serviceFee` (rounded to the nearest VND: `Math.round(courtRevenue * 500 / 10000)`) and `reconciliationAmount` (`courtRevenue - serviceFee`) with status `PENDING_PARTNER_CONFIRMATION`. A unique index on `(venue_id, period_key)` plus `ON CONFLICT DO NOTHING` keeps existing snapshots immutable; later booking changes never rewrite them. A period with no eligible booking has `statement: null` and no row is stored. `periods` always contains both half-month entries of the selected month with `{ periodKey, code, periodStart, periodEnd, ended, statement }`; `code` has the form `DS-MMYY-01` (`H1`) or `DS-MMYY-02` (`H2`). `history` returns up to 24 recent statements for the venue, newest period first.

Partner transitions lock the statement row (`SELECT ... FOR UPDATE`) and verify ownership inside the transaction. Only `PENDING_PARTNER_CONFIRMATION` can be confirmed or disputed: confirming sets `CONFIRMED`, stores the optional `partnerNote` and actor/timestamp; disputing sets `DISPUTED`, stores the mandatory `disputeReason` (1–500 trimmed characters), clears the confirmation note and records actor/timestamp. Both transitions clear any previous operations resolution fields (`resolution`, `resolutionNote`, `resolvedAt`, `resolvedByUserId`) so a statement returned by operations does not keep stale resolution data after the owner acts again. Any other status returns 409 and modifies nothing. Disputing or confirming does **not** record that money was paid; there is no payment-recording endpoint for statements.

Admins list statements with venue name, area/city and owner email, disputed first then newest period. `POST /admin/revenue/statements/:id/resolve` only accepts `DISPUTED` statements: `CONFIRM` sets `CONFIRMED` with resolution `CONFIRMED`; `RETURN` requires a nonblank note and returns the statement to `PENDING_PARTNER_CONFIRMATION` with resolution `RETURNED`. Admin resolution records `resolutionNote`, `resolvedAt`, `resolvedByUserId` and never edits the frozen amounts (`courtRevenue`, `serviceFee`, `reconciliationAmount`, `bookingCount`). `RETURN` without a nonblank note is rejected with 400 (both request validation and the repository guard); wrong status returns 409. Missing statements return 404; wrong roles return 403. All write endpoints (`confirm`, `dispute`, `resolve`) require a trusted `Origin`. Revenue tables are part of `0000_baseline.sql`; no statement sample data is seeded.

### Authentication

- Signup verifies an email OTP before creating an account with username and phone; sign-in accepts username, phone or email. Both issue a signed JWT and cookie. See [authentication.md](docs/authentication.md).
- `POST /users/forgotPassword` returns the same generic response for unknown/inactive accounts, cooldowns and provider failures. A failed delivery rolls back the new OTP so a previous valid code remains usable. Active and `RESET_REQUIRED` accounts can verify the email code to set a password; legacy `RESET_REQUIRED` accounts become active after a successful reset.
- `POST /users/signOut` requires authentication and increments the account's auth version. Password changes and resets also invalidate prior sessions.
- The cookie is `httpOnly`, `path=/`, and uses `SameSite=None; Secure` on HTTPS requests or `SameSite=Lax` on plain HTTP. Cross-origin browser clients must send credentials (`credentials: "include"`), and `CORS_ALLOWED_ORIGIN` must match their exact origin.
- `GET /users/:id` is protected by `requireAuth`: the signed cookie must be present, unexpired, and belong to an account with status `Active`. Only the account owner or an account with role `ADMIN` may read the record; other authenticated users get 403 `{ "error": "Forbidden" }`. The response contains only `id` and `reputation_score` (camelCase `reputationScore` is mapped to `reputation_score`), never `password_hash`.
- `GET` and `PATCH /users/me/profile` require the same active signed session and role `PLAYER`. PATCH also requires a trusted `Origin` (same origin as the API URL or exactly `CORS_ALLOWED_ORIGIN`), even for non-browser clients. Send JSON with exactly `{ "displayName": string, "bio": string, "readyToPlay": boolean }`: all fields are required; `displayName` is trimmed and must contain 1–80 characters after trimming; `bio` may be empty and has a 500-character maximum. Unknown fields (including role and sport assessment fields) are rejected with 400. The response contains only these three fields, not email, password hash, sports assessments, or other user data. Existing accounts start with `displayName: ""`, `bio: ""`, and `readyToPlay: false`; GET works before the first edit. Sports assessment is read-only and cannot be modified here. The defaults are part of `0000_baseline.sql`.
- Auth responses (`POST /users/signUp`, `POST /users/signIn`) return `{ "user": { id, email, phone, role, status, createdAt, reputationScore, reputationUpdatedAt, updatedAt } }` with camelCase field names; `password_hash` is always omitted.

### Other behavior

`GET /users/:id` validates the path parameter as a UUID with `z.uuid()`; an invalid UUID returns 400 `{ "error": "Invalid id" }`, and a missing user returns 404 `{ "error": "User not found" }`. CORS only adds headers when the request `Origin` equals `CORS_ALLOWED_ORIGIN` exactly; allowed preflight `OPTIONS` requests return 204, disallowed ones return 403, and every response carries `Vary: Origin`. When `DATABASE_URL` is not set, `/health/ready` reports `database: "not_configured"` and database-backed user routes return 503 `{ "error": "Database not configured" }`.

### Dev seed accounts

`npm run db:seed` runs four idempotent seeds in order: accounts (`db:seed:accounts`), sports (`db:seed:sports`), platform settings (`db:seed:settings`) and demo venues/courts/slots (`db:seed:venues`). The account seed inserts or refreshes three dev accounts and creates a personal wallet for each one when missing (upsert by email; existing seed rows get their password hash, role, display name, phone and `Active` status reset):

| Role | Email |
|---|---|
| `PLAYER` | `player@sportsync.dev` |
| `VENUE_OWNER` | `owner@sportsync.dev` |
| `ADMIN` | `admin@sportsync.dev` |

All use the development password `SportSync@123` (stored as a bcrypt hash with cost 12 in `password_hash`, same mechanism as `POST /users/signUp`, never plain text) and status `Active`, so they can sign in through `POST /users/signIn`. `deploy-backend` runs this seed after `db:migrate` in CI/CD, using the environment `DATABASE_URL` secret and without needing a `.env` file. Change these default passwords before using them on a public server.

The sport seed upserts the 3 supported sports (`FOOTBALL`, `PICKLEBALL`, `BADMINTON`). The settings seed inserts the single `platform_settings` row with default values when missing. The venue seed creates 3 `ACTIVE` venues owned by `owner@sportsync.dev` and reviewed by `admin@sportsync.dev` (football, badminton, pickleball), their courts and hourly slots for the next 7 days at 17:00–20:00 (Asia/Ho_Chi_Minh), skipping slots that already exist.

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
│   ├── seeds/      # accounts.ts, sports.ts, platform-settings.ts, venues.ts: idempotent dev seeds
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
| `npm run db:seed` | Run `db:seed:accounts`, `db:seed:sports`, `db:seed:settings`, `db:seed:venues` (loads `.env`, idempotent) |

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

`Dockerfile.dev` builds a development image (`npm ci --foreground-scripts`, `CMD ["npm", "run", "dev:docker"]`, exposes port `3000`). The sibling `Sportsync-frontend/compose.yaml` bind-mounts this repository into `/app`. Its backend service currently does not pass `DATABASE_URL`, `CORS_ALLOWED_ORIGIN` or `AUTH_SECRET`; configure those environment variables in Compose if Docker needs database-backed or authenticated endpoints.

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

Deployment applies committed Drizzle migrations with the environment's `DATABASE_URL` before deploying its Worker. Generate and review migration SQL before committing it. Migration `0013_auth_email_otp.sql` creates the shared signup/reset OTP table; the later `0015_slim_slyde.sql` is idempotent to reconcile database histories where OTP or `auth_version` already exists. Do not seed staging or production. A failed migration blocks deployment; inspect the database before retrying.
