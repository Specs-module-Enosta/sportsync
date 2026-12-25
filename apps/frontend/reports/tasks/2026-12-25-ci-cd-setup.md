# Task report: CI/CD completion

- Date: 2026-12-25
- Branch: `chore/ci-cd-complete` (from `develop`)
- Scope: root workflow + `docs/ci-cd.md`; no frontend source changes.

## Summary

- Frontend image is now published from `.github/workflows/ci.yml` only after frontend CI passes on pushes to `develop`/`main` (or manual dispatch with `publish_images: true`); PRs never publish.
- Image renamed to `ghcr.io/specs-module-enosta/sportsync-monorepo-frontend` because the old `sportsync-frontend` GHCR package rejects this repository's `GITHUB_TOKEN` (`permission_denied: read_package`). Tags: branch, `sha-<short>`, default-branch `latest`.
- Removed separate `.github/workflows/publish-docker-images.yml`; updated `docs/ci-cd.md` to match.

## Verification

- `actionlint` on `.github/workflows/ci.yml`: passed.
- `git diff --check`: passed.
- Remote workflow run / GHCR push: not executed (no commit/push authorized).

## Limitations

- `VITE_API_URL` / `VITE_APP_NAME` repository variables are not set; the image build falls back to empty values (`APP_NAME` defaults to `SportSync`).
