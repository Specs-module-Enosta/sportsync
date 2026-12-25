# Backend task reporting

- Date: 2026-12-23
- Request: Make the backend agent provide a report file after each task.
- Outcome: The backend agent and skill now require a Markdown report in `reports/tasks/` for every task and its path in the final response. Usage documentation was updated.
- Branch/base: `develop` / `develop`; no branch switch or merge.
- Changed files: `.opencode/agents/backend.md`, `.agents/skills/backend/SKILL.md`, `docs/agent-skills.md`, and this report.
- Checks: Documentation/agent-instruction changes only; application tests were not run.
- Limitations/follow-up: Agent behavior has not been exercised in a separate session.
