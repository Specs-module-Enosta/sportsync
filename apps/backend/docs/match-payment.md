# Match booking and payment

All API timestamps are UTC ISO strings. Clients display them in `Asia/Ho_Chi_Minh`.
Authenticated endpoints use the existing signed `HttpOnly` session cookie
(`credentials: include` on cross-origin clients); the PayOS webhook is authenticated
only by a checksum-key HMAC signature. JSON errors use `{ "error": "..." }`.
`POST /users/signIn` accepts `{email,password}`. `POST /users/signUp`
accepts `{email,password,role}` where `role` is `PLAYER` or `VENUE_OWNER`
(omitting it defaults to `PLAYER` for older clients); `ADMIN` is rejected.
New accounts are `ACTIVE` immediately. Both endpoints return `{user}` while
setting the signed cookie. `GET /users/me` returns
`{user:{id,email,role}}` for the current session; `POST /users/signOut`
clears it. A venue owner can list and decide bookings only for venues
associated with their account; registration alone does not create a venue,
court or slot. The current backend does not store signup name or phone fields.

| Method | Path | Role | Request | Result |
| --- | --- | --- | --- | --- |
| GET | `/court-slots` | signed-in | — | `{slots:[{id,startsAt,endsAt,price,sportCode,venueName}]}` (up to 100 free, future slots) |
| GET | `/matches` | signed-in | Optional query `sport` (`BADMINTON`\|"PICKLEBALL"\|"FOOTBALL") and `date` (`YYYY-MM-DD`, Vietnam day, matched on `startsAt`); unknown/duplicate/invalid query returns 400 `{error:"Invalid query"}` | `{matches:[{id,status,depositAmount,cutoffAt,startsAt,locationType,locationName,locationAddress,sportCode,sportName,teamName,playType,level,minPlayers,maxPlayers,filledPlayers}]}` (up to 100 open matches, ordered by `startsAt`) |
| POST | `/matches` | PLAYER | Partner venue: `{courtSlotId,minPlayers,maxPlayers}`. Manual location: `{locationType:"MANUAL",sportCode,locationName,locationAddress,startsAt,endsAt,courtPrice,minPlayers,maxPlayers}`. Both accept optional team details: `{teamName?,description?,playType?:"FIND_PLAYERS"\|"FRIENDLY",level?:"BEGINNER"\|"INTERMEDIATE"\|"ADVANCED"\|"ANY"}` | 201 `{match,participant,payment}`; private draft. Partner venue creates a booking pending venue approval; manual location has no booking (`courtBookingId:null`, `bookingStatus:"APPROVED"`) and skips venue approval |
| GET | `/matches/:id` | signed-in; draft host only | — | `{match,participant?,payment?,settlementPayment?}` |
| POST | `/matches/:id/join` | PLAYER | — | 201 `{participant,payment}` (10-minute/configured hold) |
| POST | `/matches/:id/payment-link` | PLAYER and own active hold | — | `{payment}`; retry provider link |
| POST | `/matches/:id/settlement` | host | — | `{payment}` for the exact remaining court price |
| POST | `/matches/:id/payments/wallet` | PLAYER with an active hold (DEPOSIT) or host (SETTLEMENT) | `{kind:"DEPOSIT"|"SETTLEMENT"}` | `{payment}`; debits the wallet balance, marks the payment `PAID` with `method:"WALLET"`, and applies the same confirmation logic as a PayOS payment |
| POST | `/matches/:id/withdraw` | participant before cutoff, not host | — | `{participant,refunds}` |
| POST | `/matches/:id/cancel` | host before cutoff, ADMIN override | `{reason}` | `{status:"CANCELLED"}` |
| GET | `/matches/:id/refunds` | participant/host/ADMIN | — | `{refunds}`; participants see only their own |
| GET | `/bookings` | VENUE_OWNER | — | `{bookings}` for owned venues, including `GUEST` bookings with `matchId:null` and manual payment fields |
| POST | `/bookings/guest` | owning VENUE_OWNER | `{courtSlotId,guestName,guestPhone,note?,paymentMethod:"CASH"|"BANK_TRANSFER",paymentStatus:"UNCOLLECTED"|"COLLECTED"}` | 201 `{booking}` in `CONFIRMED` status; one active, future, unbooked slot |
| POST | `/bookings/:id/decision` | owning VENUE_OWNER | `{decision:"APPROVED"|"REJECTED",reason?}` | `{status}`; rejection requires reason |
| GET | `/revenue/overview?venueId=&month=YYYY-MM` | VENUE_OWNER, own venue | — | `{venue,month,periods:[{periodKey,code,periodStart,periodEnd,ended,statement}],history}`; lazily snapshots ended periods with eligible `MATCH` + `CONFIRMED` bookings |
| POST | `/revenue/statements/:id/confirm` | owning VENUE_OWNER | `{note?}` (empty body allowed) | `{statement}`; `PENDING_PARTNER_CONFIRMATION` → `CONFIRMED` |
| POST | `/revenue/statements/:id/dispute` | owning VENUE_OWNER | `{reason}` (trimmed 1–500) | `{statement}`; `PENDING_PARTNER_CONFIRMATION` → `DISPUTED` |
| GET | `/admin/revenue/statements?status=` | ADMIN | optional `PENDING_PARTNER_CONFIRMATION`/`DISPUTED`/`CONFIRMED` | `{statements}` with venue name and owner email |
| POST | `/admin/revenue/statements/:id/resolve` | ADMIN | `{action:"CONFIRM"|"RETURN",note?}` | `{statement}`; only from `DISPUTED`; `RETURN` requires note → `PENDING_PARTNER_CONFIRMATION` |
| PATCH | `/admin/sports/:code` | ADMIN | subset of `{defaultDepositAmount,holdMinutes,cutoffMinutes,settlementTimeoutMinutes}` | `{sport}` |
| POST | `/payments/payos/webhook` | PayOS signature | signed provider payload | `{received:true}` |
| GET | `/wallets/me` | signed-in | — | `{wallet:{id,balance,currency:"VND",totalTopupThisMonth},pendingTopup,transactions}` |
| POST | `/wallets/topups` | signed-in | `{amount}` integer VND, 10,000–10,000,000 | 201 `{topup,paymentProviderUnavailable?}`; link valid 15 minutes |
| GET | `/wallets/topups/:id` | top-up owner | — | `{topup}` |
| POST | `/wallets/topups/:id/link` | top-up owner, pending and unexpired | — | `{topup}`; retries the PayOS link |

Invalid JSON/IDs return 400; missing cookie 401, wrong role/ownership 403,
unknown records 404, deadline/capacity/transition conflicts 409, missing DB
or PayOS configuration 503, provider unavailable 502. All payment amounts are
**integer VND** and chosen by the backend, except manual `courtPrice`, which the
host enters and the backend validates. A PayOS return URL or a user click
never marks payment complete.

Manual matches use the same deposit, hold, cutoff, settlement, cancel and refund
lifecycle as partner matches. They are not tied to a venue, court slot or
`court_bookings` row, so they do not enter partner revenue. Deposit amount,
cutoff, hold and settlement duration come from the sport configuration.

Venue owners can also create a direct guest booking with `POST /bookings/guest`.
It locks the slot, requires an `ACTIVE` venue/court owned by the actor and a future,
unbooked slot, and creates a `GUEST` booking in `CONFIRMED` status (`matchId: null`)
with no match room or deposit. `guestName` (2–120 characters), `guestPhone`
(10-digit Vietnamese mobile starting 03/05/07/08/09), optional `note` (max 500),
`paymentMethod` (`CASH`/`BANK_TRANSFER`) and `paymentStatus`
(`UNCOLLECTED`/`COLLECTED`) are stored as manual records only—there is no automatic
charge or refund. Guest bookings do not enter the approval loop; their nullable
detail columns are part of `0000_baseline.sql`.

## Revenue reconciliation

Revenue statements are per venue and half-month period (`H1` = day 1–15,
`H2` = day 16–end of month) evaluated in `Asia/Ho_Chi_Minh` from
`court_slots.starts_at`. Only `court_bookings` with `booking_type = 'MATCH'`
and `status = 'CONFIRMED'` are counted; `GUEST` bookings, deposits, pending
approvals, rejected or cancelled bookings are excluded. `court_revenue` is the
rounded VND sum of `total_price`; the statement snapshot stores `booking_count`,
`court_revenue`, `service_fee_rate_bps = 500` (5%),
`service_fee = round(court_revenue * 500 / 10000)`, and
`reconciliation_amount = court_revenue - service_fee`. Snapshots are immutable
and unique per `(venue_id, period_key)`; `GET /revenue/overview` lazily creates
missing snapshots for ended periods (`period_end <= now`) that contain at least
one eligible booking. Periods without eligible bookings have no statement.

A statement starts `PENDING_PARTNER_CONFIRMATION`. The owning venue owner can
confirm (`CONFIRMED`, optional note) or dispute (`DISPUTED`, mandatory reason)
only from that status; transitions lock the row with `FOR UPDATE`, check
ownership, return 404 for missing/foreign statements and 409 for invalid states.
Admins can list statements (disputed first) and resolve only `DISPUTED` rows:
`CONFIRM` sets `CONFIRMED`, `RETURN` requires a note and sets
`PENDING_PARTNER_CONFIRMATION`; frozen amounts are never edited. The next partner
confirmation or dispute clears any previous operations resolution fields, and
`RETURN` without a note is rejected with 400. Confirming a statement is not a
payment: no money is transferred, charged or marked paid.
The table is part of `src/db/migrations/0000_baseline.sql`. No statement sample
data is seeded.

The host occupies one place. A match becomes visible only after the host's
deposit webhook is verified. The venue owner must approve the reservation before
cutoff. At cutoff the Worker cron checks approval and the minimum number of paid
players; otherwise it cancels and credits each exact paid amount to its payer's
internal wallet. If the confirmed contributions do not cover the court price,
the host receives a settlement request due at `cutoffAt + settlementTimeoutMinutes`.
Successful settlement confirms the match; expiry cancels and refunds. Withdrawal
before cutoff credits the exact deposit to the participant wallet; withdrawals
at/after cutoff are rejected. Refund uniqueness is enforced per original payment,
in the same transaction as wallet credit, transaction history, notification and
audit log. No cash payout to bank or venue settlement is implemented.

## Wallet top-ups

Every signed-in account (PLAYER, VENUE_OWNER or ADMIN) has at most one
`PERSONAL` wallet. `POST /wallets/topups` accepts only an integer VND amount
from 10,000 to 10,000,000 and creates a `PENDING` top-up with a 15-minute
PayOS link (`checkoutUrl`, `qrCode`, `description` `SS<orderCode modulo
10^7>`). If PayOS is not configured or unavailable, the pending row is still
returned with `paymentProviderUnavailable: true`; the owner can retry via
`POST /wallets/topups/:id/link` while it is pending and unexpired. The same
`orderCode`/description is reused on retry, never credited twice.

The existing signed PayOS webhook handles top-ups when `orderCode` does not
match a `match_payments` row. The signature is verified first. A matching VND
amount, `paymentLinkId` matching the stored `checkoutUrl`, non-empty
`reference`, and status `PENDING` or `EXPIRED` credit the wallet balance,
append a `TOPUP` `wallet_transactions` row, mark the top-up `PAID`, and create
a notification in one transaction. `eventKey` (`topupId:reference`) makes
webhook retries idempotent. A mismatched amount/currency/link, missing
reference, or an already `PAID`/`REFUNDED` top-up is stored as
`NEEDS_RECONCILIATION`, notifies admins, and never credits the wallet.

As a server-side fallback (needed for localhost where PayOS cannot reach the
webhook), `GET /wallets/me` and `GET /wallets/topups/:id` reconcile up to five
recent `PENDING` top-ups by calling the authenticated PayOS merchant API
`GET /v2/payment-requests/{orderCode}` with `x-client-id`/`x-api-key`. Only a
provider response with status `PAID`, matching `orderCode`, both `amount` and
`amountPaid` equal to the stored top-up amount, `id` matching the stored
`checkoutUrl` payment link id, and a non-empty transaction `reference` is sent
through the same idempotent `recordTopupPayment` transaction. Provider
`PENDING`, errors, missing configuration, or mismatched paid data never credit
the wallet (mismatches become `NEEDS_RECONCILIATION`). The frontend supplies no
paid status, amount, or reference; clicking "check" only asks the server to
query PayOS. Deployed environments must still configure a public HTTPS PayOS
webhook URL to `/payments/payos/webhook`; the lookup is a recovery fallback.

`GET /wallets/me` returns the current balance, current-month completed top-up
total (Asia/Ho_Chi_Minh), the latest unexpired pending top-up, and up to 100
wallet transactions. A PayOS return URL never marks a top-up paid.

The seeded `player@sportsync.dev` account starts with a 10,000,000 VND wallet
balance so demo users do not need to top up first. `npm run db:seed:accounts`
restores that balance on every seed run; other seed accounts keep their wallets.

## Wallet payments

`POST /matches/:id/payments/wallet` with `{kind:"DEPOSIT"|"SETTLEMENT"}` pays an
`PENDING` match payment from the signed-in user's `PERSONAL` wallet. It accepts
only `PLAYER` accounts and the same ownership and deadline rules as the PayOS
flow. In one transaction it locks the match room, validates the payment, locks
the wallet (`FOR UPDATE`), checks the wallet is `ACTIVE` and the balance covers
the amount, subtracts the balance, writes a `wallet_transactions` row with
`from_wallet_id`, `match_payment_id`, and type `DEPOSIT_PAYMENT` or
`SETTLEMENT_PAYMENT`, sets `match_payments.status = 'PAID'` with
`method = 'WALLET'`, and runs the shared confirmation logic (seat `PAID`, room
opened or confirmed, notifications, audit log). An insufficient balance returns
409 `Insufficient wallet balance` and changes nothing. Paying an already `PAID`
payment returns it without a second debit. Expired holds, closed registration and
past settlement deadlines return 409 before any debit. Because no money leaves
the system, late or cancelled wallet payments are not debited; refunds of
wallet-paid matches still credit the wallet through the existing `REFUND` path.
A late PayOS webhook for a payment already paid by wallet is stored as
`NEEDS_RECONCILIATION` and never credits twice.

## Setup and operations

1. Review the existing `sports` rows (`id`, `code`, `name`) and existing active
   duplicate court bookings **on a confirmed nonproduction target**. If codes
   or names mismatch, stop before modifying data. Do not print credentials.
   Read-only preflight:
   ```sql
   SELECT id, code, name FROM sports ORDER BY id;
   SELECT court_slot_id, count(*) FROM court_bookings
   WHERE status IN ('PENDING_APPROVAL', 'APPROVED', 'CONFIRMED')
   GROUP BY court_slot_id HAVING count(*) > 1;
   ```
2. Review `src/db/migrations/0002_match_payments.sql` (nullable additions and a
   partial unique active-slot index); apply only with explicit authorization
   for that target. The index requires resolving any existing duplicate active
   reservations first; do not delete user data automatically.
3. Run `npm run db:seed:sports` only on the confirmed target, after review. The
   seed locks/inspects all sports before mutations, creates missing entries for
   only FOOTBALL, PICKLEBALL and BADMINTON, and preserves existing IDs, names and
   previously configured admin values. Initial defaults: 20,000/20,000/10,000
   VND; cutoff 120/60/60 minutes; settlement 15 minutes; hold 10 minutes.
4. Supply `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`,
   `PAYOS_API_URL`, `PAYOS_RETURN_URL`, `PAYOS_CANCEL_URL` in the runtime
   environment (not `VITE_*`). Confirm the PayOS account and callback URLs
   are for a sandbox before any end-to-end test. Configure PayOS webhook URL to
   `/payments/payos/webhook`; never accept frontend-only confirmation. Point
   `PAYOS_RETURN_URL`/`PAYOS_CANCEL_URL` at the frontend page that handles the
   return (for example `/nguoi-choi/giao-dich-cua-toi` for wallet top-ups).
5. `wrangler.jsonc` schedules both Worker environments every minute. Deploy and
   confirm cron triggers separately; the Node server has no background scheduler.
   GET/POST handlers also check server time and reject expired operations.

The current match pages require a real `?matchId=<UUID>`. Payment provider
availability, DB transaction behavior on a real Neon branch, actual webhook
delivery, cron scheduling, and migration compatibility must be verified on a
dedicated sandbox before release. This documentation does not authorize applying
a migration, publishing a Worker, or accessing production credentials.

Additional signed transfers for an already-paid order or an unexpected amount
are retained as `NEEDS_RECONCILIATION` webhook events and notified to admins,
not silently credited or marked as another paid seat. Refund-to-wallet credit
exists, and wallet balance can pay match deposits and settlements; cashing out
to a bank account is not yet supported. Operations must reconcile these events
before release.
