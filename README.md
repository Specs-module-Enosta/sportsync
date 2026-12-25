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
│       ├── ci.yml                     # Monorepo CI (backend + frontend + Worker deploy dispatch)
│       └── publish-docker-images.yml  # GHCR Docker image publishing for backend & frontend
├── compose.yaml      # One-command local Docker dev stack with hot reload
└── package.json      # Root scripts delegating to apps/backend and apps/frontend
```

## Quick Start (Docker Compose)

1. Copy `apps/backend/.env.example` to `apps/backend/.env` and fill in `DATABASE_URL`, `AUTH_SECRET`, and PayOS sandbox keys.
2. Start both services from the repository root:

```sh
docker compose up --build -d
```

- Frontend: http://localhost:3000 (API proxy: http://localhost:3000/api/health)
- Backend: http://localhost:8080 (health: http://localhost:8080/health)

Stop both services with `docker compose down`.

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
- **CI/CD:** `.github/workflows/ci.yml` automatically detects which app(s) changed (`apps/backend/**`, `apps/frontend/**`, or workflow/root files) and runs the corresponding checks, migrations against PostgreSQL 18, Wrangler dry-run, and optional deploy dispatch.
