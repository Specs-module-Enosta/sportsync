# SportSync Monorepo

Unified monorepo containing both the SportSync backend and frontend applications.

## Structure

```text
.
├── apps/
│   ├── backend/      # TypeScript ESM, Hono, Drizzle ORM, Neon PostgreSQL (Node & Cloudflare Worker)
│   └── frontend/     # React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router v7
├── .github/
│   └── workflows/
│       └── ci.yml          # Monorepo CI (checks, GHCR publish, Worker deploy)
├── compose.yaml      # One-command local Docker dev stack with hot reload
└── package.json      # Root scripts delegating to apps/backend and apps/frontend
```

## Quick Start (Docker Compose)

1. Copy `apps/backend/.env.example` to `apps/backend/.env` and fill in `DATABASE_URL`, `AUTH_SECRET`, PayOS sandbox keys, and `CLOUDINARY_URL` to enable venue image uploads.
2. Start both services from the repository root:

```sh
docker compose up --build -d
```

- Frontend: http://localhost:5173 (API proxy: http://localhost:5173/api/health)
- Backend: http://localhost:3000 (health: http://localhost:3000/health)

Stop both services with `docker compose down`.

See [docs/notifications.md](docs/notifications.md) for the centralized notification and Firebase Cloud Messaging configuration.

If frontend dependencies change while Docker Compose is already running, the named
`frontend_node_modules` volume retains the old install. Run
`docker compose exec frontend npm ci --foreground-scripts` and
`docker compose restart frontend` to refresh it without deleting the volume.

## Venue map (OpenStreetMap)

Venue owners enter their address in **Đối tác → Thông tin cụm sân**. The backend resolves coordinates with OpenStreetMap Nominatim when saving; owners may correct the pin manually if the address cannot be resolved precisely. New valid registrations are automatically ACTIVE; administrator suspensions and closed venues remain hidden. ACTIVE venues appear on public map pages (`/ban-do-san-da-nang`, `/ban-do-san-khach`), including venues with no free slots. The “Sân trống hôm nay” filter shows only venues with an available slot today.

- No map key or billing is needed. Leaflet uses OpenStreetMap tiles with attribution. Nominatim lookups are cached as venue coordinates, serialized at 1 request/second per backend instance, and limited to one legacy venue per public request. Public Nominatim and OSM tiles have fair-use limits: for high traffic, use a dedicated provider or self-hosted services.
- Apply the additive migration `0002_venue_coordinates_and_match_formats.sql` (`npm run db:migrate`, or via CI on deploy).

## Account and venue updates

- New registrations require a username and Vietnamese mobile number; email is optional. Login accepts username, phone (local or +84), or an existing email. Existing accounts keep email/phone login without an automatically assigned username.
- Password changes require the current password and invalidate all sessions. SMS password recovery is deferred; the existing recovery screens are not connected to an SMS service.
- Internal legal pages: `/dieu-khoan-su-dung`, `/chinh-sach-bao-mat`. Review their content before public release.
- Venue registrations include opening/closing times (default `00:00`–`24:00`, Vietnam time) and integer child-court counts per sport (1–100). Registration saves the venue and initial courts atomically. Outside-hours slots are unavailable on calendars, public listings, and backend booking. Existing bookings are not cancelled by an hours change.
- New migration `0003_account_venue_completion.sql` makes email nullable, adds usernames/session versions/venue hours, and normalizes legacy Vietnamese phone numbers. If canonical phone numbers collide, reconcile account ownership before migration; the unique constraint deliberately rejects the collision. Do not apply this migration against an unverified database.
- Creating bookings on behalf of guests is no longer exposed. Historical guest bookings remain readable for accounting and lifecycle handling.

## Root Scripts

- `npm run install:all` — Install dependencies for both `apps/backend` and `apps/frontend`
- `npm run lint` — Run lint/typecheck across both apps
- `npm run typecheck` — TypeScript check for backend and frontend
- `npm test` — Build and run backend unit/API tests (Node & Cloudflare Worker)
- `npm run build` — Build both backend and frontend
- `npm run worker:dry-run` — Validate Cloudflare Worker staging bundle

## Deployment Notes

- **Vercel (Frontend):** Set **Root Directory** to `apps/frontend`, Install Command `npm ci`, Build Command `npm run build`, Output Directory `dist`.
- **Cloudflare Workers (Backend):** Deploy from `apps/backend` using `apps/backend/wrangler.jsonc`.
- **CI/CD:** `.github/workflows/ci.yml` runs for pull requests and pushes to `develop`/`staging`, plus manual `workflow_dispatch`. It detects which app(s) changed (`apps/backend/**`, `apps/frontend/**`, root/workflow files), runs the corresponding checks (lint/typecheck, backend tests, migrations against disposable PostgreSQL 18, Wrangler dry-run, Vite build) and, only after those checks pass on a branch push or manual dispatch, publishes the Docker images to GHCR:
  - `ghcr.io/specs-module-enosta/sportsync-monorepo-backend`
  - `ghcr.io/specs-module-enosta/sportsync-monorepo-frontend`

  Branch-to-environment mapping:

  | Branch | Environment | Image tags | Backend Worker | Frontend |
  |---|---|---|---|---|
  | `staging` | staging | `staging`, `sha-<short SHA>` | `sportsync-backend-staging` | Vercel staging (`sportsync-frontend-staging.vercel.app`) |
  | `develop` | production | `develop`, `latest`, `sha-<short SHA>` | `sportsync-backend` | Vercel production (`sportsync-frontend.vercel.app`) |

  `develop` is the default/production branch and `staging` is the staging branch (feature branches still merge into `develop`). The backend CI dry-runs the Wrangler env matching the target branch (`production` for `develop`/PRs into `develop`, `staging` for `staging`/PRs into `staging`). `latest` is reserved for `develop` (production). Manual dispatch can skip publishing by setting `publish_images` to `false`. Pull requests never publish images.

  On backend pushes to `develop`/`staging`, after `backend-ci` passes, the `deploy-backend` job runs in GitHub Environment `production`/`staging`: it applies committed Drizzle migrations with that environment's `DATABASE_URL`, runs `npm run db:seed` to create or refresh the seed accounts, runs `npx wrangler deploy --env production|staging`, then smoke-tests `/health/ready`. Configure per-environment secrets `DATABASE_URL`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`; until all three are set, the job logs a warning and skips deploy steps instead of failing. Optionally set an environment or repository variable `WORKER_URL` to override the smoke-test base URL (defaults to the production/staging `workers.dev` URLs). Enable required reviewers on `production` to gate production deploys.
