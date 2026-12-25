# apps/web — CLAUDE.md

@AGENTS.md

## Claude Code

- A commit hook (`.claude/hooks/check-web-lint.sh`) blocks a commit when `apps/web` has changes and lint fails.
- `/code-review` before the push checks the display-versus-domain judgment in `apps/web/AGENTS.md` § Layers, which lint can't.
