# Owner UI refinements — 2026-12-29

## Requested changes

- Always display opening time as 24-hour `HH:mm`, starting at `00:00`, never browser-localized `12:00 SA`.
- Remove the secondary full-width action/navigation bars shown in the user's four screenshots. Keep the main application header and existing page-content actions.

## Files and reasons

- `apps/frontend/src/pages/partner/PartnerVenueComplexDetails.tsx`: remove secondary bar; replace native `type="time"` (browser 12-hour locale rendering) with validated text `HH:mm`, maximum five characters, default `00:00`. Closing time stays text so `24:00` is supported.
- `apps/frontend/src/pages/partner/PartnerVenuePricing.tsx`: remove secondary bar. The existing Add child court action in the main content stays available.
- `apps/frontend/src/pages/partner/PartnerBookingManagement.tsx`: remove secondary bar; primary navigation is unchanged.
- `apps/frontend/src/pages/partner/PartnerOwnerProfile.tsx`: remove secondary bar; move Change password beside Save within the profile form, with explicit `type="button"` so it cannot submit the profile.

No backend, schema, migration, Docker configuration or credentials changed for these refinements.

## Actual verification

- Frontend `npm run typecheck`: PASS after all four page changes.
- Frontend `npm run lint`: PASS after all four page changes.
- Production Vite build (`envDir: false`, API `/api`): PASS.
- `git diff --check`: PASS.
- Browser UI checks on the rebuilt app with read-only API fixtures and all writes disabled:
  - Each of the four page containers has exactly `HEADER`, `MAIN` as its element children; no intermediate secondary toolbar.
  - The primary header remains on every page.
  - Opening input is text and displays `00:00`.
  - `00:00` and `23:59` pass input validation; `24:00` and `12:00 SA` fail opening-time validation.
  - Change password remains inside the owner profile form.

These browser checks use synthetic read-only responses to inspect layout and input behavior, not real accounts or backend integration. Earlier real database integration results are recorded separately in `local-validation.md`.

## Follow-up: remove pricing refresh action

Removed only the “Làm mới” header button from `apps/frontend/src/pages/partner/PartnerVenuePricing.tsx`, as requested. Add child court, error retry and automatic reloads after changes remain intact.

Verification: frontend `npm run typecheck` PASS; `npm exec -- eslint src/pages/partner/PartnerVenuePricing.tsx` PASS. No backend or database changes.

## Follow-up: remove venue-details header action group

Removed the complete three-button group (“Quay lại Sân & bảng giá”, “+ Thêm sân con”, “+ Đăng ký cụm sân”) from `apps/frontend/src/pages/partner/PartnerVenueComplexDetails.tsx`, matching the user's screenshot. Removed its now-unused navigation/reset code and corrected the venue-less guidance to refer to registration from Overview. Registration via Overview's existing `?create=1` link and the registration/edit form remain unchanged.

Verification: frontend `npm run typecheck` PASS; `npm exec -- eslint src/pages/partner/PartnerVenueComplexDetails.tsx` PASS. No backend or database changes.

## Follow-up: remove availability secondary navigation

Removed the secondary white toolbar containing “Tổng quan” and “Sân & bảng giá” from `apps/frontend/src/pages/partner/PartnerAvailabilityMaintenance.tsx`, as shown in the user's screenshot. The main application header and calendar controls remain unchanged.

Verification: frontend `npm run typecheck` PASS; `npm exec -- eslint src/pages/partner/PartnerAvailabilityMaintenance.tsx` PASS. No backend or database changes.

## Follow-up: mouse-wheel map zoom

Enabled Leaflet `scrollWheelZoom` in both `apps/frontend/src/ui/components/VenueMap/VenueMap.tsx` and `apps/frontend/src/ui/components/VenueMap/LocationPicker.tsx`. Mouse-wheel zoom now applies to shared public/player venue maps and the venue location picker, without requiring Ctrl. Existing buttons, markers, click-to-pick coordinates and map cleanup remain unchanged.

Verification: frontend `npm run typecheck` PASS; `npm exec -- eslint src/ui/components/VenueMap/VenueMap.tsx src/ui/components/VenueMap/LocationPicker.tsx` PASS. No browser wheel interaction test was run for this change. No backend or database changes.

## Follow-up: remove registration approval status text

Removed “Trạng thái: Tự động duyệt khi đăng ký hợp lệ” from the venue registration form in `apps/frontend/src/pages/partner/PartnerVenueComplexDetails.tsx`. Status information remains available when editing an existing venue; automatic approval behavior is unchanged.

Verification: frontend `npm run typecheck` PASS; `npm exec -- eslint src/pages/partner/PartnerVenueComplexDetails.tsx` PASS. No backend or database changes.

## Follow-up: single map location field and contained map layers

- Merged the venue address, area and city inputs into one “Địa điểm trên bản đồ” field accepting a full address or Plus Code with locality (for example `3658+HF Hải Châu, Đà Nẵng, Việt Nam`). Added backend `POST /courts/location/resolve` with Open Location Code decoding and Nominatim forward/reverse lookup, returning the point plus area/city only when a Vietnamese place is found; unresolvable input returns 422 instead of guessed coordinates. LocationPicker uses a local `isolate` stacking context so Leaflet layers cannot cover the sticky header. Removed the two helper paragraphs requested by the user.
- Files: `apps/backend/src/location-code.ts`, `apps/backend/src/geocoding.ts`, `apps/backend/src/modules/courts/venue-location.service.ts`, `courts.schema.ts`, `courts.controller.ts`, `courts.routes.ts`, `apps/frontend/src/lib/courts-api.ts`, `apps/frontend/src/pages/partner/PartnerVenueComplexDetails.tsx`, `apps/frontend/src/ui/components/VenueMap/LocationPicker.tsx`.
- Verification: backend `npm test` PASS (179/179, including Plus Code, resolver and Node/Worker auth tests); frontend `npm run typecheck` PASS; targeted ESLint PASS. No database migration was added.

## Follow-up: venue registration toast and child-court redirect

- Added a small global `ToastHost` (`src/ui/components/Toast`, `src/lib/toast.ts`, mounted in `App.tsx`) that displays the venue-registration success message as a fixed toast with auto-dismiss and close button.
- After successful venue registration, `PartnerVenueComplexDetails.tsx` now navigates to `/doi-tac/them-san` (child-court registration), passing the created venue and first selected sport so `PartnerAddVenue.tsx` preselects them. Existing update/delete behavior and initial atomic child-court creation are unchanged. Corrected the add-court footer note that still implied manual admin approval.
- Verification: frontend `npm run typecheck` PASS; targeted ESLint PASS; frontend production build PASS; backend `npm test` PASS (179/179). No backend or database changes.

## Follow-up: remove add-court secondary toolbar

Removed the secondary white toolbar showing the current venue name and “Sân con & bảng giá” from `apps/frontend/src/pages/partner/PartnerAddVenue.tsx`, as requested. The Add child court form, venue selector, in-content navigation and main application header remain unchanged.

Verification: frontend `npm run typecheck` PASS; `npm exec -- eslint src/pages/partner/PartnerAddVenue.tsx` PASS. No backend or database changes.
