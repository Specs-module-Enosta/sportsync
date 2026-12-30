# Sport Sync frontend

## Player profile

The player profile and edit screens load `GET /users/me/profile` and save
`PATCH /users/me/profile` with the signed-session cookie (`credentials: include`).
Players can change their display name (1–80 characters), introduction (up to
500 characters), and readiness to join a team. The backend restricts these
operations to the signed-in PLAYER account; sports assessments cannot be edited
here. A new profile starts with an empty name and can be completed on the edit
screen. Profile data needs a configured backend database and the corresponding
schema migration; neither the frontend nor the API creates sample profile data.

## Match booking and payment

The match discovery, create, join, payment, withdrawal and venue-owner booking
pages use the backend API (`VITE_API_URL`, or `/api` through the Vite proxy),
with signed-session cookies (`credentials: include`). The create page obtains
real court-slot IDs from `/court-slots`; the discovery page obtains open matches
from `/matches`, and match links carry `?matchId=<UUID>`. Partners choose their
own pending bookings from `/bookings`. Old static screens elsewhere in the
prototype are not a source of payment or booking truth.

The backend selects the sport deposit and deadlines, and PayOS webhook
confirmation—not a frontend click—changes payment state. Withdrawals before
cutoff and canceled matches credit verified contributions to the internal
wallet; the actual refund status is shown from `/matches/:id/refunds`. The
provider keys belong only in the backend environment; `VITE_*` variables
are public. The frontend does not initiate venue payouts or bank withdrawals.
See the backend `docs/match-payment.md` for API details and operational steps.

Web push setup and the browser permission flow are documented in
[`docs/web-push-fcm.md`](docs/web-push-fcm.md). Backend service-account and
Cloudflare setup are documented in `sportsync-backend/docs/web-push-fcm.md`.

## Public partner venue discovery

The public “Sân đối tác” page (`/san-doi-tac`) requests `GET /public/venues`
without a session. Search, sport, area, Vietnam calendar date and optional
start/end times filter real available slots at active venues/courts. The list
shows matching court and slot counts and the lowest **per-slot** price; it does
not invent ratings, distances, photos or refresh times. If a venue has no
eligible free slots, it is not shown. The page handles loading, empty results
and retryable errors. The detail link passes venue ID and date to
`/chi-tiet-san`, which requests `GET /public/venues/:id?date=` and shows only
real free slots and prices. A signed-in PLAYER can submit `POST /bookings/direct`
for a selected slot and pay from the wallet shown on the page; 401 prompts sign-in
and returns to the detail page, 402 prompts a wallet top-up, 409 reloads
availability. The server confirms the booking and debits the wallet in one
transaction, so the slot becomes `BOOKED` in the owner's schedule and the owner
booking list shows wallet payment as collected. Cancelling a wallet-paid direct
booking before it starts refunds the full amount to the player's wallet.
The legacy guest detail and slot-selection routes no longer display fabricated
availability; neither displays photos, ratings or opening hours without data.

## Public guest discovery (not signed in)

The guest pages keep their existing designs and use public read-only APIs without
a session. `/kham-pha-doi-khach` loads open teams from `GET /public/teams`
(optional `search` and `sport`) and the SOS preview from `GET /public/sos`;
search, sport cards and sport chips update the URL query. `/chi-tiet-doi-khach?id=`
loads `GET /public/teams/:id` and shows real schedule, venue, host, members,
successful contributions, fund progress, deadline and remaining places. Join
actions open `/dang-nhap`; the share popover shows and copies the real public link.
`/tim-nguoi-gap-sos-khach` lists open SOS requests grouped by start time with
sport counts and an SOS-radius filter. `/ban-do-san-khach` keeps the illustrative
map and lists real public partner venues for today from `GET /public/venues` with
search, sport and area filters. `/` shows up to two real public venues and passes
its search text or chosen sport to the guest explore page. Invalid or missing
team links show a safe state; all guest lists have loading, empty and retryable
error states. Legacy auth-recovery mock screens are not linked to the active
sign-in/sign-up flow and need an email/OTP provider; they remain out of scope.

## Guest booking (venue owner)

The partner “Đặt sân hộ khách” page loads the signed-in owner's real venues and slots
from `GET /courts/owner`. Only `ACTIVE` venues and courts with future `AVAILABLE` slots
can be selected, one slot per booking. The owner enters the guest's name (2–120
characters), a 10-digit Vietnamese mobile number (starting 03/05/07/08/09), an optional
note (max 500 characters), a manual payment method (`CASH`/`BANK_TRANSFER`) and
collection state (`UNCOLLECTED`/`COLLECTED`). Confirming calls `POST /bookings/guest`;
the server returns the created `CONFIRMED` guest booking (`matchId: null`) and rejects
inactive, past or already-booked slots. Payment recording is manual only—the app never
charges or refunds automatically and does not treat a click or return URL as a payment.
Guest bookings appear in the existing booking-management list with a “Đặt hộ khách”
badge and on the booking detail page without approval/rejection controls. This flow
requires backend migration `0005_guest_booking_details.sql` to be applied to the target
database; no sample guest booking data is seeded.

## Revenue reconciliation (venue owner and admin)

The partner “Doanh thu & đối soát” page loads the signed-in owner's real venues
from `GET /courts/venues`, then calls `GET /revenue/overview?venueId=<UUID>&month=YYYY-MM`
for the selected venue and month. There is no per-court filter: each statement is
per venue and half-month period in `Asia/Ho_Chi_Minh` (`H1` = day 1–15,
`H2` = day 16–end of month). Only `MATCH` bookings with status `CONFIRMED` count;
guest bookings, deposits, pending approvals and cancelled bookings are excluded.
A period receives a statement only after it has ended and only when it has
eligible bookings; the backend snapshots the 5% service fee and the
reconciliation amount when the statement is created (`DS-MMYY-01`/`DS-MMYY-02`).
The page always shows both half-month tabs for the month, the snapshot values,
and up to 24 recent statements in the venue history.

While a statement is `PENDING_PARTNER_CONFIRMATION`, the owner can confirm it
(`POST /revenue/statements/:id/confirm`, optional note up to 500 characters) or
dispute it (`POST /revenue/statements/:id/dispute`, mandatory reason 1–500
characters). Disputed statements wait for operations review; confirming a
statement does **not** mean payment was received and the app has no payment
recording screen for statements. Old static dates and sample statement data are
not used by this page. The state pages “Đã xác nhận bảng kê” and “Bảng kê đang
được rà soát” only display optional router state passed to them and otherwise
show neutral copy without invented dates or amounts.

The admin “Đối soát doanh thu” page (`/quan-tri/doi-soat-doanh-thu`, linked from
the admin sidebars) lists statements from `GET /admin/revenue/statements`,
optionally filtered by status (`PENDING_PARTNER_CONFIRMATION`, `DISPUTED`,
`CONFIRMED`), with venue, owner email, snapshot amounts, partner notes and
dispute reasons. For `DISPUTED` statements an admin can call
`POST /admin/revenue/statements/:id/resolve` with action `CONFIRM` (optional
note) or `RETURN` (mandatory note) to send the statement back to the owner.
Admin resolution never edits the frozen snapshot amounts and never records a
payment. This flow requires backend migration `0006_revenue_reconciliation.sql`
to be applied to the target database; no sample statement data is seeded.

## Develop with Docker (one command, hot reload)

Keep `Sportsync-frontend` and `Sportsync-backend` as sibling directories.
From `Sportsync-frontend`, start both services with one command:

```sh
docker compose up --build -d
```

Open http://localhost:5173. Both repositories are bind-mounted into their dev
containers: Vite updates frontend files and `tsx watch` restarts the backend
after TypeScript edits, without rebuilding images or restarting containers.
The frontend uses `/api` and Vite proxies requests to the backend container;
check http://localhost:5173/api/health. The backend is also available directly
at http://localhost:3000/health. Both ports bind only to the local machine.
The development backend allows the frontend origin `http://localhost:5173`
for cookie-protected match mutations. Authentication and database routes still
require `AUTH_SECRET` and `DATABASE_URL` to be supplied for a confirmed
development database; Compose intentionally does not invent or inject secrets.
For a separate production Nginx image, pass an absolute API origin at build
time (for example `--build-arg VITE_API_URL=http://localhost:3000` during a
local-only test). The bundled `nginx.conf` does not proxy `/api`; with the
default relative `/api` URL, that image alone cannot reach the backend.
Registration offers player and venue-owner roles. After signup, a venue owner
goes to the venue registration screen and can submit a venue for admin approval
while entering courts, prices and free slots; sign-in goes to the owner's booking
management. Only an admin can approve or reject a pending venue, and only
approved venues with active courts expose slots to players. Editing an approved
or rejected venue's name, address, area or city returns it to `PENDING_REVIEW`
without deleting its slots or existing bookings. Rejection reasons are required
but not yet retained, and no paperwork or ownership-proof documents are stored.
The previous `sportsync-frontend-local` and `sportsync-backend-local` containers
are no longer needed.

After the first build, use `docker compose up -d` to start both again.
If dependencies change, run `docker compose exec frontend npm ci --foreground-scripts`
or `docker compose exec backend npm ci --foreground-scripts` as appropriate.
Rebuild only after changing a dev Dockerfile or needing a fresh base image.
Stop both dev services with `docker compose down`. The production Dockerfiles
are unchanged: production images still require a new build for source changes.

## Frontend agent

The project-local OpenCode subagent is `.opencode/agents/frontend.md`. Ask the
main agent to **use the frontend subagent** for frontend tasks. It follows the
existing `.agents/skills/frontend/SKILL.md` workflow; it does not run
automatically on every code edit.
