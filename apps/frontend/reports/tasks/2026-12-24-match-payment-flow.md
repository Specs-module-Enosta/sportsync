# Match participation UI — 2026-12-24

Request: integrate creation, discovery/join, VietQR/PayOS payment status,
withdrawal/refunds, host settlement/cancellation and partner booking approval.
Outcome: main player and partner pages now use backend responses; they do not
declare payment successful from a click or show old mock QR/payment success.

Branch/base: `feat/booking-match-payment-flow` from local `develop`. No commit.

Changed files: `src/lib/matches-api.ts`,
`src/pages/public/{KhamPhaDoi,TaoDoi4XacNhan,XacNhanThamGiaDoi,ThanhToan}.tsx`,
`src/pages/player/NguoiChoiChiTietKeoCuaToi.tsx`,
`src/pages/partner/DoiTacChiTietLuotDat.tsx`,
`src/pages/states/routes.ts`, `README.md`, this report.

Checks: `npm ci` passed (subagent); `npm run lint`, `npm run typecheck` and
`npm run build` passed. No frontend test script is defined in `package.json`.
No live API/DB/PayOS integration or browser visual test was performed.

Limitations: the pages need backend deployment, a real match ID, an authenticated
session and PayOS sandbox configuration. Earlier prototype wizard steps and
other unrelated pages remain illustrative. Wallet spending, bank withdrawal,
venue payout and admin sport-configuration UI are not part of this change.

## Follow-up: English page names, auth and Docker

Same branch, still uncommitted. Renamed 105 page files/components across
public/player/partner/admin/states to English, updated route and direct imports
while preserving Vietnamese URL paths and display strings. Added
`src/lib/auth-api.ts`; `src/pages/public/{SignIn,SignUp}.tsx` now use backend
auth, and `src/ui/components/AccountMenu/AccountMenu.tsx` loads the signed-in
user and signs out. Signup offers only email/password because that is all the
backend currently stores; it creates a player account. Match/payment API
integration remains as described above; unrelated prototypes remain
illustrative. Compose sets local backend CORS origin and README explains the
production image's required absolute API URL (no Nginx `/api` proxy).

Checks: lint, typecheck, build passed; `docker compose build` and production
frontend `docker build --build-arg VITE_API_URL=http://localhost:8080` passed.
Temporary Nginx container returned HTTP 200 for `/dang-nhap` and `/dang-ky`,
then was stopped. Browser rendered both routes without console errors and
showed a 502 error on test login via the existing Compose backend rather than
fake success. Compose backend remains unhealthy because its existing mounted
`node_modules` volume lacks `@hono/node-server`. No DB/PayOS integration or
authenticated end-to-end test, volume replacement, commit or deploy.
