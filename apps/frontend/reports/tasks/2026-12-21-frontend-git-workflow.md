# Task report: Frontend Git workflow

- Date: 2026-12-21
- Branch: `develop`
- Base branch for future feature branches and merges: `develop`

## Summary

- Consolidated project guidance into the single `frontend` Agent Skill.
- Added feature branch naming rules, task report requirements, and the explicit “gộp nhánh” merge trigger targeting `develop`.
- Documented that merge does not imply permission to push, and that conflicts or failed checks must stop for user input.

## Files changed for this task

- `.agents/skills/frontend/SKILL.md`
- `docs/agent-skills.md`

## Verification

- `npx skills list`: confirmed only the `frontend` project skill is available.
- Git status was inspected. The working tree also contains other uncommitted project changes; they were left untouched.

## Limitations / follow-up

- No merge or push was performed.
- No application code changed in this task, so lint/build were not rerun.
