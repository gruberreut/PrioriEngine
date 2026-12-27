## 70. Check that referenced paths exist (`doc-path-check`)

**Blocked by:** § 72
§ 72 moves rules between the agent docs; the last item keeps the script's file list in step with those moves.

Stale agent context has already needed a fix once (commit 2811b98, "Split CLAUDE.md into root + per-area files and fix stale agent context", 2026-10-19). A script checks that every backticked file path in the agent docs resolves, so a renamed or moved file can't leave a dangling reference. It comes before § 71 and § 72 so it catches the broken references those two moves would otherwise leave.

Related: § 36 and § 84's spec/route sync check, which follow the same allowlisted-check pattern.

- [x] Script that checks every backticked path in `AGENTS.md`, the `CLAUDE.md` files, `documentation/PROCESS.md`, `guidelines/`, `tasks/README.md`, `.claude/skills/` and `.github/pull_request_template.md` resolves: `scripts/check-doc-paths.mjs`, with tests in `scripts/check-doc-paths.test.mjs`
- [x] Allowlist for intentional mentions: historical names (`TASKS.md`, `design.md` in `documentation/PROCESS.md`) and placeholders (`PascalCase.tsx` in `apps/web/guidelines/COMPONENT_BEST_PRACTICES.md`)
- [x] Run it as its own job (`doc-paths`) in § 69's workflow
- [x] Add the job to the "main: PR checks required" ruleset so a red check blocks the merge
- [x] Decided (user, 2026-12-19): no `git commit` hook; CI alone catches a stale path before the merge (`documentation/PROCESS.md` § CI)
- [x] Keep its file list current as § 72 moves files. Checked on 2026-12-27 after § 72: its patterns cover all 18 agent docs

**Verified by:** the CI job is green on the PR, and a throwaway commit citing a missing path turns it red (both seen: PR #41 green, throwaway PR #42 red and closed unmerged).
