# CLAUDE.md

@AGENTS.md

## Claude Code

- Hooks in `.claude/hooks/` block some commits and pushes; the message says how to fix it. They don't check that the task files match the change.
- `/finish-pr` is for once a PR exists: it checks an open PR, and cleans up after a merged one.
- Area guides load when you work in their folder: `apps/web/CLAUDE.md`, `apps/api/CLAUDE.md`, `packages/engine/CLAUDE.md`.
