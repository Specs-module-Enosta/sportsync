# Task Report: Partner Role Polish & CORS Fix

- **Date:** 2026-12-25
- **Branch:** `fix/partner-role-polish` (based on `develop`)
- **Scope:** Strictly `VENUE_OWNER` backend fixes: added `PUT` to CORS `Access-Control-Allow-Methods` (unblocking cross-origin `PUT /courts/:courtId/schedule`) and added `GET/PATCH /courts/owner-profile` with ownership/role guards and duplicate-phone `409` handling.

## Changed Files

- `src/middlewares/cors.ts`
- `src/modules/courts/courts.schema.ts`
- `src/modules/courts/courts.repository.ts`
- `src/modules/courts/courts.service.ts`
- `src/modules/courts/courts.controller.ts`
- `src/modules/courts/courts.routes.ts`
- `test/app.test.mjs`
- `test/courts.test.mjs`

## Verification

- `npm run lint`: **PASS**
- `npm test`: **PASS** (108/108 tests across Node & Worker)
- `npm run build`: **PASS**
- `npx wrangler deploy --dry-run --env staging`: **PASS** (`1482.24 KiB / gzip 277.41 KiB`)
