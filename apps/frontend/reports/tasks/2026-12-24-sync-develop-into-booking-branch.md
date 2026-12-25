# Sync remote develop into booking branch — 2026-12-24

On `feat/booking-match-payment-flow` (original base: local `develop`), committed
existing work as `b763c85`, fetched `origin/develop` at `ffca8e9`, then merged
its two new commits. Parallel page renames conflicted: kept this branch's
English filenames and functional API/signup pages, removed duplicate remote
names, and adopted ASCII hyphens in route titles across the six route files.
URLs were not changed. This report and those six route files are the resulting
merge changes.

Checks: no unmerged paths, `git diff --cached --check` passed, and frontend
lint, typecheck and build passed. No push or deployment. Database/PayOS
limitations described in the earlier match-payment report are unchanged.
