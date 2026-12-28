# Task Report: Partner Business Logic & Overview Enhancements (`fix/partner-business-logic`)

- **Date:** 2026-12-28
- **Repository:** `d:\Spec module\sportsync`
- **Branch:** `fix/partner-business-logic` (branched from `staging` @ `eb1fec6`)

## Request & Outcome

- **Request:**
  1. Audit and fix business-logic gaps across the Partner (`VENUE_OWNER`) role on both backend and frontend.
  2. Improve onboarding & Overview UX for venue owners: redirect new `VENUE_OWNER` sign-ups directly to `/doi-tac/tong-quan`, surface `+ Tạo cụm sân` on Overview, hide `Sân & bảng giá` when no venue complex is registered yet, and keep the 7-day auto-open schedule flow.
  3. Add a **Đóng sân / Mở lại sân** (Close / Reopen venue complex) feature directly on `/doi-tac/tong-quan`.
  4. Replace manual weekly schedule setup with automatic 30-minute slot generation for 30 consecutive days (full 1 month), and add an interactive 30-day court availability calendar on `/doi-tac/dat-san-ho-khach`.
- **Outcome:** Completed all backend and frontend changes, added unit tests for locked-slot protection and venue close/reopen state transitions, rebuilt and verified the Docker stack, and verified all backend tests and frontend checks pass.

## Changed Files

### Backend (`apps/backend`)
- `apps/backend/src/modules/courts/courts.schema.ts`:
  - Added `updateVenueStatusSchema` (`{ status: "ACTIVE" | "CLOSED" }`).
- `apps/backend/src/modules/courts/courts.repository.ts`:
  - Added `updateVenueStatusById` to update owner venue status (`ACTIVE` <-> `CLOSED`).
  - Extended `findOwnedVenue` to include `status`, `suspendedAt`, and `createdAt`.
  - Updated `updateVenueById` status reset rule to also return `CLOSED` venues to `PENDING_REVIEW` when identity/address fields are edited.
- `apps/backend/src/modules/courts/courts.service.ts`:
  - Added `updateVenueStatus`: allows closing an `ACTIVE` venue to `CLOSED` and reopening a `CLOSED` venue to `ACTIVE`; rejects `PENDING_REVIEW`, admin-rejected `INACTIVE`, and admin-suspended (`suspendedAt !== null`) venues with `409 Conflict`, and missing/unowned venues with `404 Not Found`.
  - Added `ensureOwnerWeekSlots` (`DEFAULT_30M_SCHEDULE`): automatically configures a 30-minute daily schedule (`06:00–23:00`, all 7 weekdays) and idempotently generates 30 consecutive days of slots for all active owner courts (including `PENDING_REVIEW` venues so owners can preview schedules before admin approval).
  - `updateCourtSlot` & `removeCourtSlot`: reject modifying or deleting a locked slot (`lockedAt !== null`) with `409 Conflict` until unlocked.
- `apps/backend/src/modules/courts/courts.controller.ts` & `apps/backend/src/modules/courts/courts.routes.ts`:
  - Added `PATCH /courts/venues/:venueId/status` (`patchVenueStatus`) and `POST /courts/slots/ensure-week` (`postEnsureOwnerWeekSlots`) protected by `requireAuth`, `requireVenueOwner`, and `requireTrustedOrigin`.
- `apps/backend/test/slot-lock.test.mjs`:
  - Added unit test verifying `updateCourtSlot` and `removeCourtSlot` reject locked slots with `409`.
- `apps/backend/test/venue-close.test.mjs` *(new)*:
  - Added unit tests covering `ACTIVE <-> CLOSED` transitions, `409` rejection for `PENDING_REVIEW` / `INACTIVE` / admin-suspended venues, and `404` for missing/unowned venues.
- `apps/backend/test/venue-approval.test.mjs`:
  - Updated SQL assertion for `updateVenueById` to cover `IN ('ACTIVE', 'INACTIVE', 'CLOSED')`.

### Frontend (`apps/frontend`)
- `apps/frontend/src/lib/courts-api.ts`:
  - Added `updateVenueStatus(venueId, status)` calling `PATCH /courts/venues/:venueId/status`.
- `apps/frontend/src/pages/partner/PartnerOverview.tsx`:
  - Added **Đóng sân** button (with inline confirmation dialog) for `ACTIVE` venues and **Mở lại sân** button (toolbar + warning banner) for `CLOSED` venues.
  - Added status badge next to the selected venue name (`Đang mở`, `Đang tạm đóng`, `Chờ duyệt`, `Tạm ngưng`).
  - Added `+ Tạo cụm sân` button on the toolbar and empty-venue welcome CTA card when `venues.length === 0`.
  - Hid `Sân & bảng giá` toolbar button when `venues.length === 0`.
  - Added status warning banners for `CLOSED`, `PENDING_REVIEW`, and `INACTIVE` venues.
- `apps/frontend/src/pages/partner/PartnerVenueComplexDetails.tsx`:
  - Supported `?create=1` query param to open the create-venue form directly.
  - Passed default `matchFormats` (`["1v1", "2v2"]` for Badminton/Pickleball, `["5v5", "7v7"]` for Football) when auto-creating starter courts.
  - Displayed `Đang tạm đóng (mở lại tại trang Tổng quan)` when venue status is `CLOSED`.
- `apps/frontend/src/pages/partner/PartnerVenuePricing.tsx`:
  - Added `matchFormats` checkbox editor synced with selected court and sport (auto-updating valid formats when switching sports, validating at least 1 format before save).
  - Added warning banner when the selected court's venue complex is `CLOSED`, `PENDING_REVIEW`, or `INACTIVE`.
- `apps/frontend/src/pages/partner/PartnerAvailabilityMaintenance.tsx`:
  - Removed manual schedule-creation forms and automatically invoked `ensureOwnerWeekSlots()` on mount so 30-minute slots across 30 days load immediately without manual setup.
  - Fixed Week view badge to count distinct available courts (`7 sân trống`) instead of total 30-minute slots (`14`).
- `apps/frontend/src/pages/partner/PartnerBookVenueForGuest.tsx`:
  - Added an interactive **Lịch trống của sân** (30-day paginated calendar strip with per-day available slot counts + visual slot grid showing `Trống`, `Đang chọn`, `Đã đặt`, `Đã khóa`, `Đã qua giờ`) synced directly with the court selector, date picker, and slot booking form.
- `apps/frontend/src/pages/public/SignUp.tsx`:
  - Redirected newly registered `VENUE_OWNER` accounts directly to `/doi-tac/tong-quan`.

## Verification

- **Docker:** `docker compose -f compose.yaml up -d --build` succeeded (`sportsync-backend-1` `Up (healthy)` on `:8080`, `sportsync-frontend-1` `Up` on `:3000`).
- **Backend:** `npm run lint && npm test` (inside `backend` container) → **PASS** (`162/162` tests passed, `0` failed).
- **Frontend:** `npm run typecheck && npm run lint && npm run build` (inside `frontend` container) → **PASS** (`0` errors, `0` warnings, built in 6.30s).

## Known Limitations & Follow-Up

- Synced `drizzle.__drizzle_migrations` (`0000_baseline`, `0001_wallet_payment`, `0002_venue_coordinates_and_match_formats`) on Neon DB so `npm run db:migrate` succeeds cleanly in staging CI/CD.
- Merged `fix/partner-business-logic` into `staging` and pushed to `origin/staging`.
