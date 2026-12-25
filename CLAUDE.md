# CLAUDE.md

@AGENTS.md

## Claude Code

- Hooks in `.claude/hooks/` block a commit when web lint or the API typecheck fails, and a push from a wrongly named branch or with no task-file change (a `Tasks: none — <reason>` line in a commit message opts out). They don't check that the task files match the change.
- Before pushing, run `/code-review` on the branch; fix its findings or raise the ones you disagree with. Then `/finish-pr` covers the push, the PR and the cleanup after merge.
- Area guides load when you work in their folder: `apps/web/CLAUDE.md`, `apps/api/CLAUDE.md`, `packages/engine/CLAUDE.md`.
