# Report: <Title>

- **Type:** Feature | Bug fix
- **Scope:** FE | BE | Full-stack
- **Branch(es):** `<feat|fix>/<scope>-<slug>` (base: `develop`)
- **Slug:** `<slug>`
- **Date:** `<YYYY-MM-DD>`
- **Status:** Done | Partial | Blocked
- **Report path:** `.reports/<features|bugs>/<slug>/report.md`

## Summary

One-paragraph summary of what was implemented/fixed and the final outcome.

## Acceptance Criteria

| # | Acceptance Criterion | Status | Notes |
|---|---|---|---|
| AC-1 | ... | Done / Partial / Not done | ... |

## Implementation Status

- **Overall:** Done / Partial / Blocked
- **BE checks (`npm run lint`, `npm test`, `npm run build`, `wrangler --dry-run`):** Pass / Fail / N/A
- **FE checks (`npm run typecheck`, `npm run lint`, `npm run build`):** Pass / Fail / N/A
- **Unimplemented / partial ACs:** list with reasons
- **Deviations from plan:** list

## File Changes

| Repo | Status | File | Description |
|---|---|---|---|
| BE / FE | M / A / D | `path/to/file` | ... |

## Review Results

- **Verdict:** Approve / Request changes
- **AC satisfaction:** AC-1 Done, AC-2 Partial, ...

### Findings

**Critical**
- `path/to/file:line` - issue - impact - fix

**High**
- ...

**Medium**
- ...

**Low / Nitpicks**
- ...

## Testing Results

### Unit / Build / Bundle Checks
- Backend: `...` -> Pass / Fail
- Frontend: `...` -> Pass / Fail

### API / Integration Checks (if applicable)
| Endpoint | Method | Expected | Actual | Result |
|---|---|---|---|---|

## Open Items / Follow-ups

- Blocking open questions
- Migration / environment actions requiring user authorization
- Deferred items and known risks
