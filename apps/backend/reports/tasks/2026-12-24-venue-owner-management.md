# Task Report: Venue Owner Management APIs (DB-backed, Excluding Create Venue)

- **Date:** 2026-12-24
- **Branch:** `feat/venue-owner-management` (based on `develop`)
- **Scope:** Implemented venue-owner management APIs directly on the existing database schema (`venues`, `courts`, `court_slots`, `sports`, `court_bookings` — zero new migrations), excluding venue creation:
  - Quản lý thông tin cụm sân hiện có (`GET /courts/venues`, `PATCH /courts/venues/:venueId`)
  - Quản lý sân con hiện có (`GET /courts/owner`, `PATCH /courts/:courtId`)
  - Thiết lập loại môn thể thao (`GET /courts/sports`, active `sportId` validation)
  - Thiết lập khung giờ khả dụng (`POST /courts/:courtId/slots`, `PATCH /courts/:courtId/slots/:slotId`, `POST /courts/:courtId/slots/:slotId/remove`)
  - Quản lý giá thuê sân (`PATCH /courts/:courtId/pricing` batch update on unbooked slots + per-slot price edit)

## Changed Files

- `src/modules/courts/courts.schema.ts`
- `src/modules/courts/courts.repository.ts`
- `src/modules/courts/courts.service.ts`
- `src/modules/courts/courts.controller.ts`
- `src/modules/courts/courts.routes.ts`
- `test/courts.test.mjs`

## Verification

- `npm run lint`: **PASS**
- `npm test`: **PASS** (41/41 tests across Node & Worker)
- `npm run build`: **PASS**
- `npx wrangler deploy --dry-run --env staging`: **PASS** (1398.08 KiB / gzip 260.74 KiB)

## Notes

- Pre-existing local modification in `.env.example` was left untouched; do not commit real credentials.
