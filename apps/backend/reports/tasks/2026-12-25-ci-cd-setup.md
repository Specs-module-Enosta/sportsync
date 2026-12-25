# Task report: CI/CD completion

- Date: 2026-12-25
- Branch: `chore/ci-cd-complete` (from `develop`)
- Scope: root `.github/workflows/ci.yml` and docs; no backend source changes.

## Summary

- Consolidated GHCR publishing into `.github/workflows/ci.yml` so backend/frontend images publish only after their CI jobs succeed on `develop`/`main` pushes (or manual dispatch with `publish_images: true`).
- Renamed published images to `ghcr.io/specs-module-enosta/sportsync-monorepo-backend` / `-frontend` to avoid the existing packages linked to the old standalone repositories (`permission_denied: read_package`).
- Unified tags: branch, `sha-<short>`, and default-branch `latest`.
- Fixed change detection (full history, `github.event.before` diff), moved deploy token to job-level env, added concurrency/timeouts, bumped action majors, removed `.github/workflows/publish-docker-images.yml`.
- Updated `AGENTS.md` and `README.md` CI/CD sections.

## Verification

- `actionlint` on `.github/workflows/ci.yml`: passed.
- `git diff --check`: passed.
- Remote workflow run / image push: not executed (no commit/push authorized).

## Limitations

- `Specs-module-Enosta/Sportsync-deploy` is not reachable (404); Worker deploy dispatch remains optional until configured.
- Repo Actions variables `VITE_API_URL` / `VITE_APP_NAME` are unset.
