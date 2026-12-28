# Task Report: Frontend UI & Layout Polish (`fix/ui-layout-polish`)

- **Date:** 2026-12-25
- **Repository:** `d:\Spec module\sportsync` (`apps/frontend`)
- **Branch:** `fix/ui-layout-polish`
- **Base branch:** `develop`

## Request & Outcome

- **Request:** Audit and fix UI/layout issues across the SportSync frontend (UI-only, preserving API contracts and business logic), specifically fixing the long email overflow in the AccountMenu popover card and syncing the updated `ExploreTeams` page into the monorepo.
- **Outcome:** Fixed text overflow, flex truncation, z-index stacking, avatar fallback/shrinking, mobile header spacing, form alignment, and responsive grids across 9 frontend files, and verified with `typecheck`, `lint`, and `build`.

## Changed Files

- `apps/frontend/src/ui/components/AccountMenu/AccountMenu.tsx`:
  - Fixed email overflow outside the popover card by adding `min-w-0 flex-1 overflow-hidden` on the text column, `w-full truncate` + `title` tooltip on the email, and `shrink-0` on `Avatar`.
  - Added `z-50 max-w-[calc(100vw-2rem)]` on the popover container to prevent stacking/viewport overflow.
  - Localized raw role labels (`PLAYER` → `Người chơi`, `VENUE_OWNER` → `Chủ sân đối tác`, `ADMIN` → `Quản trị viên`).
  - Fixed `"Sẵn sàng thi đấu"` row wrapping by making label `min-w-0 flex-1 truncate` and badge concise (`Hồ sơ`, `shrink-0`).
  - Converted `"Xem hồ sơ cá nhân"` to a semantic `<button type="button">` with visible focus outline.
- `apps/frontend/src/ui/components/Avatar/Avatar.tsx`:
  - Added `shrink-0` to prevent avatar squishing in flex rows, and rendered a clean fallback user silhouette SVG when no `image` is provided.
- `apps/frontend/src/ui/components/WalletMenu/WalletMenu.tsx`:
  - Hid the `+ Nạp tiền` pill on narrow mobile viewports (`mobile:hidden`) to prevent `AppHeader` horizontal overflow in `player` mode.
- `apps/frontend/src/ui/components/AppHeader/AppHeader.tsx`:
  - Added `Thông tin chủ sân` (`/doi-tac/thong-tin-chu-san`) to the partner dropdown menu and `max-w-[calc(100vw-2rem)]` + `truncate` for safe mobile rendering.
- `apps/frontend/src/pages/public/ExploreTeams.tsx`:
  - Synchronized `/kham-pha-doi` layout with `GuestExploreTeams` (Hero + search + Quick Entry Actions, 3-sport filter cards, **Tìm người gấp SOS**, **Đội đang tìm thêm người**, **Sân đối tác Đà Nẵng** connected to `getPublicVenues`, and bottom CTA banner).
- `apps/frontend/src/pages/player/PlayerProfile.tsx`:
  - Added `break-words` on display name, `whitespace-pre-line break-words` on bio, `shrink-0` on readiness badge, and `items-center` on the error action bar.
- `apps/frontend/src/pages/player/PlayerEditProfile.tsx`:
  - Aligned error actions (`items-center`) and checkbox label (`cursor-pointer items-start`, `mt-0.5 shrink-0`).
- `apps/frontend/src/pages/public/VenueDetails.tsx`:
  - Added `break-all` on `bookedId` UUID so it does not overflow the booking summary aside.
- `apps/frontend/src/pages/public/SignIn.tsx`:
  - Added `PasswordToggleButton` eye toggle and consistent focus outlines to match `SignUp.tsx`.
- `apps/frontend/src/pages/public/SignUp.tsx`:
  - Updated stale helper copy to reflect saved name/phone fields and made the 2-column role radio grid stack on mobile (`mobile:grid-cols-1`).

## Verification

Executed via `docker compose -f compose.yaml run --rm --no-deps frontend sh -c "npm run typecheck && npm run lint && npm run build"`:

- `npm run typecheck` (`tsc --noEmit`): **PASS** (0 errors)
- `npm run lint` (`eslint .`): **PASS** (0 errors, 0 warnings)
- `npm run build` (`vite build`): **PASS** (built in 5.58s)

## Known Limitations & Follow-Up

- The running container `sportsync-frontend-frontend-1` on port `3000` is still from the previous directory. Restarting Docker Compose from `d:\Spec module\sportsync` (`docker compose up -d --build`) will serve these monorepo UI updates live on `http://localhost:3000`.
- No git commit or push was performed; waiting for explicit user confirmation.
