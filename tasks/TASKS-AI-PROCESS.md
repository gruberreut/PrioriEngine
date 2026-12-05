# AI process tasks

How AI-assisted development is set up and enforced in this repo: the agent rule files (`AGENTS.md` and the `CLAUDE.md` files), hooks, skills, PR checks, templates for design docs and task sections, and the structure of the task files themselves. Product infrastructure (deployment, analytics, app tooling such as lint rules for app code) belongs in `TASKS-TECH.md`.

Read this file when `TASKS-BUGS.md` has no open, unblocked items, and before `TASKS-TECH.md` (see `CLAUDE.md` § Task Tracking). Process gaps compound across every later task, the same reason bugs come first.

**Priority order:** in numeric order. Each section builds on the ones before it: § 69's CI runs the checks the later sections add, § 70's path check verifies the moves in § 71 and § 72, § 72 is written once with § 71's final paths, and § 73's task-section template follows § 71's header format.

Section numbers are shared with `TASKS-BUGS.md`, `TASKS-TECH.md`, `TASKS-FEATURES.md` and `TASKS-DONE.md`, and never reused. A number missing here is in one of those files.

---

## 69. PR checks in CI (`pr-checks-ci`) — high priority

Lint is enforced only by a Claude Code hook (`.claude/hooks/check-web-lint.sh`), and tests and typechecks aren't enforced anywhere, so whether checks run depends on which tool made the commit. A GitHub Actions workflow runs them on every PR to `main`. Local hooks stay as fast feedback; CI becomes the source of truth.

Related: § 38 (deployment, which stays separate), § 57 in `TASKS-DONE.md` (the existing Storybook workflow, `.github/workflows/storybook-pages.yml`: Node 24, `actions/checkout@v7`, `actions/setup-node@v7`), § 63 in `TASKS-DONE.md` (the API typecheck script CI will run), § 10.7 in `TASKS-DONE.md` (why the lint hook exists), § 36 (the naming check could run in CI once built).

- [x] Confirm the Node version with the user, add it as `.nvmrc`, and point both workflows' `actions/setup-node` at it with `node-version-file`. Decided: Node 26, the current Active LTS (24 is in maintenance, and 25, which the user ran, is end-of-life); keeping it current is § 74
- [x] Confirm the Postgres major version with the user for the service container. Decided: 16, matching the user's machine; § 74 moves local and CI to a newer major together
- [ ] Add `.github/workflows/pr-checks.yml`, triggered by `pull_request` to `main`, with `permissions: contents: read`, `ubuntu-latest` runners only (never larger runners) and no paid services. One job per package, with unique names, since required checks are matched by name:
  - [ ] `engine`: `npm run typecheck`, `npm test`
  - [ ] `api`: `npm run typecheck -w @priori/api`, `npm test -w @priori/api`, against a `postgres` service container with a `pg_isready` health check, and `TEST_DATABASE_URL` pointing at it
  - [ ] `web`: `npm run lint -w @priori/web`, `npm run build -w @priori/web`, `npm test -w @priori/web`
  - [ ] Each job uses `actions/setup-node` with `cache: npm`, then `npm ci`. Only `actions/*` actions, pinned to a version
- [ ] Build it on a branch with a draft PR and iterate until green. Fix each failure that came from something the user's machine provides implicitly (a database, env vars, uncommitted files) explicitly, and list the ones from the agent's first draft in the PR's "How AI was used"
- [ ] Decide with the user whether the checks become required on `main` (a ruleset or branch protection rule), and whether admins can bypass them. Record the decision in `documentation/PROCESS.md`
- [x] `documentation/PROCESS.md`: a new entry for CI, recording that it's free only while the repo stays public (standard GitHub-hosted runners are free for public repos), and why only `actions/*` actions are used (a third-party action runs with access to the repo). In § Hooks, mark the "no CI planned" reasoning in the web lint entry as superseded, without deleting it
- [x] Update `CLAUDE.md` § Commands and `apps/web/CLAUDE.md` § Lint must pass to say CI runs these checks

**Verified by:** the draft PR shows one green check per job (`engine`, `api`, `web`), and a deliberately broken lint or test on a throwaway commit turns the matching check red. That commit is reverted or dropped before merge, so it never reaches `main`.

---

## 70. Check that referenced paths exist (`doc-path-check`)

Stale agent context has already needed a fix once (commit 2811b98, "Split CLAUDE.md into root + per-area files and fix stale agent context", 2026-10-19). A script checks that every backticked file path in the agent docs resolves, so a renamed or moved file can't leave a dangling reference. It comes before § 71 and § 72 so it catches the broken references those two moves would otherwise leave.

Related: § 36 and § 16's spec/route sync check, which follow the same allowlisted-check pattern.

- [ ] Script that checks every backticked path in `AGENTS.md`, the `CLAUDE.md` files, `documentation/PROCESS.md`, `guidelines/`, `tasks/README.md` and `.claude/skills/` resolves
- [ ] Allowlist for intentional mentions: historical names (`TASKS.md`, `design.md` in `documentation/PROCESS.md`) and placeholders (`PascalCase.tsx` in `guidelines/COMPONENT_BEST_PRACTICES.md`)
- [ ] Run it as its own job in § 69's workflow
- [ ] Run it in a `git commit` hook when any of the checked files change
- [ ] Keep its file list current as § 71 and § 72 move files

**Verified by:** the CI job is green on the PR, and a throwaway commit citing a missing path is blocked by the hook and turns the CI job red.

---

## 71. Task files as directories with generated indexes (`task-dirs-indexes`)

- **Active files are too big to read.** `TASKS-TECH.md` has grown past the size that justified the split in `documentation/PROCESS.md`. PROCESS.md's own trigger to revisit per-feature files ("when the first feature with an HLD starts") was met by § 56.
- **The archive is too big to read.** `TASKS-DONE.md` grows with every archived section. It's rarely read, but when it is, finding one past section means loading all of it. With one file per section, only that section is read.
- **Archiving becomes a move.** Today it means cutting a section out of one file and pasting it into another in numeric order. Afterwards it's a `git mv` of one file into `tasks/done/`, so the content can't change on the way and the diff shows a rename.

Target: one directory per category (`tasks/bugs/`, `tasks/ai-process/`, `tasks/tech/`, `tasks/features/`, `tasks/done/`), one file per top-level section named by number and slug (e.g. `56-client-data-store.md`), and an `INDEX.md` per directory listing section number, title, priority, open/total items and "Blocked by". The indexes are generated by a script from the section files, never edited by hand. The agent reads the indexes in priority order, then only the section it picks.

- [ ] Define the fixed section header format the generator parses: the title line (`## N. Title` plus slug), a priority line, "Blocked by" / "Depends on" lines, and the `Type:` line, kept in archived sections so the archive still records each section's category
- [ ] Decide: bugs as one file per `10.N` bug (so each fixed bug is archived with a `git mv` like any other section) or one file for § 10; where the unnumbered "Open Issues" and "Resolved open issues" lists go; and whether references become just `§ N`, looked up in the indexes, so archiving a section doesn't break the paths pointing to it (today `.github/workflows/storybook-pages.yml` points to "`tasks/TASKS-TECH.md` § 57", but § 57 is in `TASKS-DONE.md`)
- [ ] Generator script for the `INDEX.md` files, `tasks/done/` included
- [ ] Keep the indexes from drifting: CI (§ 69) regenerates them and fails on any diff; optionally a commit hook rebuilds them too
- [ ] Rewrite the archiving rule in `CLAUDE.md`: a finished section is archived by `git mv` into `tasks/done/`, adding its `Type:` line. The "in numeric order" and "no stub" rules go, since file names and the index replace them
- [ ] Update `.claude/hooks/check-tasks.sh` so that, as today, archiving alone (a move into `tasks/done/`) doesn't count as a task-file change
- [ ] Move every section in a pure-move commit, verified by a content-parity script
- [ ] Update every reference to the old layout: `CLAUDE.md`, the hooks, `.claude/skills/finish-pr/SKILL.md`, `tasks/README.md`, `.github/pull_request_template.md`, and every `§ N` path reference in code comments, design docs and workflows
- [ ] Record the decision in `documentation/PROCESS.md` § Task tracking, with the rejected alternatives: keep the single files; a generated index over the single files without splitting them (cuts what's read to choose work, but not what's read to open one archived section, and doesn't make archiving a move)

**Verified by:** the parity script reports identical section content before and after the move; hand-editing an `INDEX.md` on a throwaway commit turns the CI check red; and the first section archived after the change shows in its PR as a rename into `tasks/done/`, with only the `Type:` line added.

---

## 72. `AGENTS.md` as the tool-agnostic entry file (`agents-md-entry`)

Today `CLAUDE.md` holds every rule and `AGENTS.md` holds only the approval policies, so tools that read only `AGENTS.md` miss task tracking, the branch workflow, HLD → LLD and the decision logs.

- [ ] Move every tool-agnostic rule into `AGENTS.md`, starting with a short routing table: where things live, and what to read for which kind of task
- [ ] `CLAUDE.md` keeps `@AGENTS.md` plus Claude-only content: hooks, `/code-review`, `/finish-pr`
- [ ] Move the engine CLI flags block from `CLAUDE.md` § Commands to `packages/engine/CLAUDE.md`
- [ ] Decide how area rules reach other tools: an `AGENTS.md` per area imported by its `CLAUDE.md`, or the reverse
- [ ] Write the always-loaded files in a concise style: instructions, one rule per bullet, no reasoning (`documentation/PROCESS.md` has it), examples only where a rule is ambiguous without one
- [ ] Move procedures used at one particular moment (archiving, section numbering, the PR finishing steps) into skills or linked docs, leaving a one-line pointer in the always-loaded file
- [ ] Record the concise style in `documentation/PROCESS.md` as the rule for new always-loaded content
- [ ] Claude Code loads the same rules as before
- [ ] Record the decision in `documentation/PROCESS.md`, marking the "`AGENTS.md` is imported into `CLAUDE.md`" entry superseded where it changes

**Verified by:** the user reviews a mapping from every rule in the old `CLAUDE.md` to where it now lives (a new file, a skill or a linked doc), with the word counts of the always-loaded files before and after. The user also checks in `/memory` that a fresh Claude Code session loads the expected rule files.

---

## 73. Templates for design docs and task sections (`doc-templates`)

- [ ] Decide where the templates live
- [ ] `hld.md` and `lld.md` templates. Each starts with fixed `Tracked in: <file> § N` and `Status: draft | approved` lines and ends with a "Verified by" section
- [ ] Task-section template matching § 71's header format
- [ ] Bring the existing design docs in line: `documentation/techDesign/task-list-delete/lld.md` has no "Tracked in" line (it should point to `TASKS-DONE.md` § 29), and the status is written differently across the others
- [ ] Rule in `AGENTS.md` (§ 72): a new design doc or task section starts as a copy of its template

**Verified by:** a grep shows every design doc opens with both fixed lines in the template's form, and the user reviews the templates.
