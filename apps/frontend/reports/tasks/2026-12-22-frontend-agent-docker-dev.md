# Frontend agent and Docker development

- Date: 2026-12-22
- Branch: `chore/frontend-agent-docker-dev`
- Base branch: `develop`

## Summary

- Add an OpenCode `frontend` subagent that follows the existing frontend skill.
- Add one Docker Compose development stack for frontend and backend, with
  bind-mounted source, Vite hot reload and backend `tsx watch`. Proxy `/api`
  from Vite to the backend. Keep production Dockerfiles unchanged.
- Replace the old `*-local` containers with dev services on the same host
  ports (frontend 3000, backend 8080).

## Changed files

- `.opencode/agents/frontend.md`
- `Dockerfile.dev`
- `compose.yaml`
- `vite.config.js`
- `README.md`
- `docs/agent-skills.md`
- `reports/tasks/2026-12-22-frontend-agent-docker-dev.md`
- `../Sportsync-backend/Dockerfile.dev`, `package.json`, `package-lock.json`,
  `README.md` (backend branch: `chore/backend-docker-dev`, base: `develop`)

## Verification

- `npm ci`: passed (0 vulnerabilities).
- `npm run lint`: passed.
- `npm run build`: passed.
- `docker compose config` and `docker compose up --build -d`: passed for both
  services. GET `/` returned HTTP 200; GET `/api/health` returned the expected
  backend JSON.
- Frontend bind-mount probe changed from `before` to `after` without rebuilding
  or restarting; the temporary file was removed.
- Backend `/health` response changed live through `tsx watch` and returned to
  its original response after removing the temporary probe; no rebuild.
- Backend `npm ci` (0 vulnerabilities), `npm run lint`, and `npm test`:
  passed (8 tests).
- Removed only `sportsync-frontend-local` and `sportsync-backend-local`.
  `docker compose up -d` recreated both dev services without rebuilding.
  Frontend at `http://localhost:3000` returned HTTP 200; backend
  `http://localhost:8080/health` and proxy
  `http://localhost:3000/api/health` returned healthy JSON.

## Limitations

- Production Nginx images still need rebuilding for source changes; the dev
  stack on ports 3000/8080 hot-reloads source instead.
- Dependency changes require `npm ci` inside the relevant development container.
- The Compose file expects frontend and backend repositories to be siblings.
