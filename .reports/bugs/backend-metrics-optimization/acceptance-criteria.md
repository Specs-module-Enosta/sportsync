# Backend metrics optimization

## Request

Reduce backend latency and resource metrics as much as safely possible, without increasing cost, changing API behavior, or editing `.env`.

## Scope

- Backend code only.
- Preserve Node and Cloudflare Worker behavior.
- No environment, deployment, schema, or paid-infrastructure changes.

## Acceptance criteria

1. Existing API contracts and behavior remain unchanged, including response bodies/statuses, authentication, maintenance handling, and Node/Worker parity.
2. No `.env` values are read, modified, or exposed; no database migrations or additional paid resources are introduced.
3. Any performance change is tied to an evidenced backend bottleneck and improves the relevant P99 latency under a comparable workload. Do not claim a metric improvement from code inspection or unit tests alone.
4. Existing backend typecheck, tests, build, and Worker compatibility checks pass; add focused regression coverage for any changed behavior.
5. Report measured results, limitations, and any remaining bottlenecks. “Lowest possible” is not a verifiable target without a defined workload and cannot be guaranteed.

## Evidence and open question

The supplied dashboard shows request-duration P99 of 1.39 s, CPU-time P99 of 295 ms, wall-time P99 of 2.83 s, startup time of 204 ms, and error rate of 1.6%. It does not identify a route or workload. The backend currently creates and closes a Neon `Pool` per `withDb` operation, and maintenance middleware performs a database lookup before most non-exempt routes. These are candidates to profile, not confirmed causes; the project explicitly requires per-call pool cleanup for Worker compatibility.

The slowest route and request workload were not provided. A source-level review found that `player.repository.listTeams` awaits five independent detail reads sequentially after loading rooms and repeatedly scans all participants once per room. The approved change parallelizes those existing reads and counts active participants in one pass. This affects player team, overview, and history responses without changing their API contract.

The change can raise concurrent database connections for these player requests. No deployment or production load test was run, so the end-to-end P99 and cost impact remain unverified and require deployment-side measurement under the same workload.
