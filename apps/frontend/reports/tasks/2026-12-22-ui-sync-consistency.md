# Task report: Synchronize SportSync UI and guest homepage

- Date: 2026-12-22
- Branch: `fix/ui-sync-consistency`
- Base: `develop`

## Summary

- Audited all 107 TSX pages across public, player, partner, admin, and state flows for header, branding, route, and input consistency.
- Created a single unified `AppHeader` (`src/ui/components/AppHeader/`) + `BrandLogo` (`src/ui/components/BrandLogo/`) exported from `src/ui/index.ts`, replacing all 51 duplicated navbars across guest (7), player (35), and partner (9) pages, and deleted the redundant `GuestHeader` component plus 5 dead hidden `<aside data-layer-name="Sidebar">` blocks.
- Improved `TrangChu.tsx` layout and visual consistency: moved `<header>` and `<footer>` outside `<main>`, replaced the frozen search input with interactive form state, replaced bare sport buttons with `SportCard` components, added sport `Badge` chips to `VenueCard`s, aligned the two CTA cards' bottom buttons, styled the 3 onboarding steps as numbered cards, and added `BrandLogo` to the footer.
- Unified SportSync branding across Auth (`DangNhap`, `DangKy`, `DangKyThietLapHoSo`, `QuenMatKhau`, `DatLaiMatKhau`, `XacThucTaiKhoan`, `ChuSan*`), Partner (`DoiTac*`, with sticky header), and Admin (`QuanTriVien*`) portals using `BrandLogo`, and standardized `"Sport Sync"` to `"SportSync"` across 20 files (`index.html`, `src/config.js`, and 18 page files).
- Made `src/pages/player/ChuKeoMaQrDiemDanh.tsx` header sticky (`sticky top-0 z-30`) to match all other player pages.
- Fixed 131 read-only controlled inputs (`value` without `onChange`) across 43 files by converting static mock fields to `defaultValue` (and state-backed input on `TrangChu.tsx`).

## Changed files

- Added: `src/ui/components/AppHeader/AppHeader.tsx`, `src/ui/components/AppHeader/index.ts`, `src/ui/components/BrandLogo/BrandLogo.tsx`, `src/ui/components/BrandLogo/index.ts`
- Modified: `src/ui/index.ts`, `index.html`, `src/config.js`
- Modified: `src/pages/public/TrangChu.tsx`, `src/pages/public/SanDoiTac.tsx`, `src/pages/public/KhamPhaDoiKhach.tsx`, `src/pages/public/ChiTietDoiKhach.tsx`, `src/pages/public/BanDoSanKhach.tsx`, `src/pages/public/ChiTietSanKhach.tsx`, `src/pages/public/TimNguoiGapSosKhach.tsx`, `src/pages/public/DangNhap.tsx`, `src/pages/public/DangKy.tsx`, `src/pages/public/DangKyThietLapHoSo.tsx`, `src/pages/public/QuenMatKhau.tsx`, `src/pages/public/DatLaiMatKhau.tsx`, `src/pages/public/XacThucTaiKhoan.tsx`, `src/pages/public/ChuSanBuoc2ThongTinTaiKhoan.tsx`, `src/pages/public/ChuSanHoSoChoDuyet.tsx`, `src/pages/public/ChuSanHoSoDangKyDoiTac.tsx`, `src/pages/public/ChuSanXacThucTaiKhoan.tsx`, `src/pages/public/BanDoSanDaNang.tsx`, `src/pages/public/TaoDoi1ThongTinDoi.tsx`, `src/pages/public/TaoDoi2SanVaThoiGian.tsx`, `src/pages/public/TaoDoi3ThietLapQuyChung.tsx`
- Modified: `src/pages/player/*` (10 files: sticky header on `ChuKeoMaQrDiemDanh.tsx`, brand name & `defaultValue` fixes)
- Modified: `src/pages/partner/*` (9 files: sticky header, `BrandLogo`, and `defaultValue` fixes)
- Modified: `src/pages/admin/*` (12 files: `BrandLogo`, brand name, and `defaultValue` fixes)
- Modified: `src/pages/states/HuyKeo.tsx`, `src/pages/states/KhamPhaKeoChuaCoDuLieu.tsx`, `src/pages/states/YeuCauRutLui.tsx` (`defaultValue` fixes)
- Added: `reports/tasks/2026-12-22-ui-sync-consistency.md`

## Verification

- Route & consistency audit: 106 routes valid, 0 broken `navigate(...)` targets, 0 remaining `"Sport Sync"` mismatches, 0 read-only controlled inputs without `onChange`.
- `npm run lint`: passed (0 errors, 0 warnings).
- `npm run typecheck`: passed.
- `npm run build`: passed (`dist/` built in 879ms).
- `npm ci`: not run because `package.json` and `package-lock.json` were unchanged.
- Browser verification (`http://localhost:4173/`): verified desktop (`1440x900`) and mobile (`390x844`) layouts, 0 console/network errors, editable `#home-search`, aligned CTA cards, consistent sticky `GuestHeader` on `/`, `/san-doi-tac`, and `/kham-pha-doi-khach`, and responsive mobile drawer; fixed the two findings from the first pass (`/dang-nhap` logo and `max-lg` tablet header collapse) and rebuilt cleanly.
- No automated test script is defined in `package.json`.

## Known limitations / follow-up

- Pages remain static/mock UI prototypes pending backend API integration.
- The 83 placeholder empty `onClick={() => {}}` handlers in static mock controls remain unchanged until feature workflows are wired up.
- Changes are currently uncommitted on branch `fix/ui-sync-consistency` (not merged into `develop` or pushed).
