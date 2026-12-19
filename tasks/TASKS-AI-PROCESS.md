# AI process tasks

How AI-assisted development is set up and enforced in this repo: the agent rule files (`AGENTS.md` and the `CLAUDE.md` files), hooks, skills, PR checks, templates for design docs and task sections, and the structure of the task files themselves. Product infrastructure (deployment, analytics, app tooling such as lint rules for app code) belongs in `TASKS-TECH.md`.

Read this file when `TASKS-BUGS.md` has no open, unblocked items, and before `TASKS-TECH.md` (see `CLAUDE.md` § Task Tracking). Process gaps compound across every later task, the same reason bugs come first.

**Priority order:** in numeric order. Each section builds on the ones before it: § 69's CI runs the checks the later sections add, § 70's path check verifies the moves in § 71 and § 72, § 72 is written once with § 71's final paths, and § 73's task-section template follows § 71's header format. § 88 (Architecture Decision Records) is low priority, and the exception to numeric order: it comes after the slideIndex bug (§ 10.11, already fixed), § 76 (verify the client data store in the running app), § 30 (tasks and ranking results in the client store) and § 38 (deployment), all in `TASKS-TECH.md`.

Section numbers are shared with `TASKS-BUGS.md`, `TASKS-TECH.md`, `TASKS-FEATURES.md`, `TASKS-DONE.md` and the archive files in `done/`, and never reused. A number missing here is in one of those.

---

## 70. Check that referenced paths exist (`doc-path-check`)

Stale agent context has already needed a fix once (commit 2811b98, "Split CLAUDE.md into root + per-area files and fix stale agent context", 2026-10-19). A script checks that every backticked file path in the agent docs resolves, so a renamed or moved file can't leave a dangling reference. It comes before § 71 and § 72 so it catches the broken references those two moves would otherwise leave.

Related: § 36 and § 84's spec/route sync check, which follow the same allowlisted-check pattern.

- [x] Script that checks every backticked path in `AGENTS.md`, the `CLAUDE.md` files, `documentation/PROCESS.md`, `guidelines/`, `tasks/README.md`, `.claude/skills/` and `.github/pull_request_template.md` resolves: `scripts/check-doc-paths.mjs`, with tests in `scripts/check-doc-paths.test.mjs`
- [x] Allowlist for intentional mentions: historical names (`TASKS.md`, `design.md` in `documentation/PROCESS.md`) and placeholders (`PascalCase.tsx` in `guidelines/COMPONENT_BEST_PRACTICES.md`)
- [x] Run it as its own job (`doc-paths`) in § 69's workflow
- [x] Add the job to the "main: PR checks required" ruleset so a red check blocks the merge
- [x] Decided (user, 2026-12-19): no `git commit` hook; CI alone catches a stale path before the merge (`documentation/PROCESS.md` § CI)
- [ ] Keep its file list current as § 71 and § 72 move files

**Verified by:** the CI job is green on the PR, and a throwaway commit citing a missing path turns it red (both seen: PR #41 green, throwaway PR #42 red and closed unmerged).

---

## 71. Task files as directories, one file per section (`task-dirs`)

The task system is a tool, not a product: as simple as possible while still letting the user add, prioritise and track tasks. In a team this would be Jira. Today, choosing work can mean reading three whole files (19,950 words on 2026-12-19: `TASKS-BUGS.md` 824, `TASKS-AI-PROCESS.md` 2,593, `TASKS-TECH.md` 16,533; with a bug open, only the first), and archiving means cutting a section out of one file into another.

**Decided (user, 2026-12-19):**

- **Layout.** One directory per category: `tasks/bug/`, `tasks/ai-process/`, `tasks/tech/`, `tasks/feature/`, `tasks/done/`. One file per top-level section, and one per `10.N` bug. A directory with no files (e.g. no open bugs) counts as empty, not as an error.
- **File name.** `p<1|2|3>-<N>-<category>-<slug>.md`, the category being the directory's name, kept so that a file in `done/` still says what kind of work it was. Priority (p1 high, p2 normal, p3 low or deferred) lives only here; within a level, the lower number comes first. Changing it is a `git mv`.
- **Order.** "Do X after Y" is a line in X: `**Blocked by:** § N, § M`. It holds only section or bug numbers; explanations go on the next line.
- **Archiving.** A `git mv` into `tasks/done/`, file name unchanged, no `Type:` line. `TASKS-DONE.md` and the files already in `tasks/done/` stay as they are: they're almost never read, and nothing is added to `TASKS-DONE.md` any more.
- **Index.** No `INDEX.md` in git. `scripts/tasks/task-index.mjs` prints it on demand, and the agent runs it as the first step of choosing work.
- **References.** Plain `§ N`, so a move never breaks one. To find a section's file: `git ls-files tasks | grep -E '/(p[1-3]-)?<N>-'`. A number with no file of its own is in `TASKS-DONE.md`.
- **No Open Issues list.** An open issue is a low-priority task, and any decision it needs is an item in that task.

**Step 1: scripts, tested on fixture files**
- [x] `scripts/tasks/task-index.mjs`: walks the categories in read order and stops at the first with an open, unblocked section. Lists sections in priority order with open/total items and each blocker's status (open or done), until it has shown 5 unblocked ones (`--limit` changes the number). `--all` lists everything. Fails loudly on a file name or "Blocked by" line it can't parse. A section with no checkboxes counts as open
- [x] `scripts/tasks/check-tasks-consistency.mjs`: numbers are unique across `tasks/`, `done/` and `TASKS-DONE.md` included; file names match the format, their directory and the number in the heading; no fully ticked section is outside `done/`, and no open item inside it; every "Blocked by" target exists, and no sections block each other in a loop; every file is in one of the task directories. In `done/` it accepts names with and without a priority, and a `Type:` line, if present, must match the name
- [x] Tests for both
- [x] Replace the Open Issues list in `TASKS-FEATURES.md` with § 89 and § 90; its third issue, the carousel's swipe direction, is already an item in § 33

**Step 2: pure move**
- [ ] Move every active section and bug into its own file, with no content changes; then delete the four active files
- [ ] A content-parity script shows each section is identical before and after, and lists every line not carried over (the old files' introductions and the § 10 header). Its output goes in the PR description

**Step 3: content edits**
- [ ] Remove the priority suffixes, "Priority order" and "Priority:" lines and "filed out of order" notes; add the "Blocked by" lines
- [ ] Turn references that name one of the four active files into `§ N`, in active sections, code comments and docs, and fix the wrong one in `.github/workflows/storybook-pages.yml`. Archived sections stay unchanged
- [ ] Reword items this section makes out of date (§ 70, § 73, § 86, § 88), and put the next runtime check's date in § 74's title

**Step 4: rules and tooling**
- [ ] `CLAUDE.md` § Task Tracking: run the index script first; shorten the numbering and archiving procedures to a pointer. Update `tasks/README.md`. Both say `TASKS-DONE.md` is a closed archive
- [ ] `.claude/hooks/check-tasks.sh` and `remind-tasks.sh`: an unedited rename into `tasks/done/` doesn't count as a task change; ticking the last items and archiving does
- [ ] `scripts/tasks/next-task-number.sh`: read the new layout, and both layouts on open PRs' branches
- [ ] The `finish-pr` and `harness-review` skills, `.github/pull_request_template.md`, and the file list and allowed old names in `scripts/check-doc-paths.mjs`
- [ ] Run the scripts' tests and the consistency check as a CI job, and add it to the "main: PR checks required" ruleset

**Step 5: record the decision**
- [ ] `documentation/PROCESS.md` § Task tracking: the decision, the entries it supersedes, and the rejected alternatives: keep the single files; a generated index over them; committed `INDEX.md` files kept in sync by CI; priority in a header line. Include the words read to choose work, before and after
- [ ] Archive this section

**Verified by:** the parity script reports identical content; `doc-paths` and the consistency job are green; a throwaway commit with a duplicate section number turns the job red; the index script's output for the live repo matches what the user would pick by hand; and the PR description has the before and after word counts.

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

---

## 78. PR template: running-app check and a short summary (`pr-template-summary`)

Found by an external review of the § 56 / § 69 work: PRs #22 and #23 each mention in passing that they weren't tried in the running app, which is easy to miss (§ 76 does that check now).

- [ ] "How I verified it" gets a required line: "Tried in the running app: yes / no, and why not", so skipping it is a visible decision
- [ ] A finishing step in `CLAUDE.md` § Branch Workflow, between `/code-review` and the push: for a PR that changes `apps/web`, or API behaviour the UI shows, the agent runs the app (the `/run` skill or Claude in Chrome), goes through the changed flows at a phone and a desktop width, and reports what it checked, with screenshots where layout changed. The result goes in the "Tried in the running app" line; "no, because…" stays allowed (e.g. a docs-only PR). The user's review on GitHub stays the final check, and Storybook review stays the user's own
- [ ] Every PR description opens with a 2–3 line summary (what changed, how it was verified, known gaps), with the detail below
- [ ] Update `.github/pull_request_template.md` and `CLAUDE.md` § Branch Workflow (step 5), and check `.claude/skills/finish-pr/SKILL.md`'s audit of the template's sections
- [ ] Record the decision in `documentation/PROCESS.md` (§ Branch and PR workflow)

**Verified by:** the next PR opened after this one has the summary and the running-app line, the next web PR's line names the flows the agent checked in the running app, and `/finish-pr` flags a description without them.

---

## 88. Architecture Decision Records (`adr-system`) — low priority

Decisions and their reasoning are spread across `documentation/ARCHITECTURE.md` (~7,800 words), `documentation/PROCESS.md` (~5,800 words) and the HLD and LLD files. To check one decision, an agent has to read or search a long file. A decision can appear in several places, and a superseded one is edited inside a long section. An Architecture Decision Record (ADR) gives each significant decision one short, numbered file that the agent reads only when it's relevant, so agents don't undo deliberate choices.

**Priority:** low. It comes after the slideIndex bug (§ 10.11, already fixed), § 76 (verify the client data store in the running app), § 30 (tasks and ranking results in the client store) and § 38 (deployment), all in `TASKS-TECH.md`.

**Blocked by:** § 76, § 30 and § 38 (`TASKS-TECH.md`).

Related: § 70 (path check), § 71 (generated indexes), § 72 (concise style for always-loaded files), § 83 (harness review, `done/83-ai-process-harness-review.md`), and § 86 (`TASKS-TECH.md`), which splits `ARCHITECTURE.md` into one page per part and rejects "one file per decision" for that page structure.

- [ ] Settle the overlap with § 86 before starting: whether ADRs replace § 86's rule ("a decision goes on the page of the part it belongs to") or come after the split, with the pages describing the system and linking to ADRs. Update whichever section lands second
- [ ] Decide where ADRs live, and record it as ADR-0001, "Record decisions as ADRs", with the rejected alternatives: one folder with an index (e.g. `documentation/adr/`) vs. ADRs next to the code they affect. Either way, an agent changing an area must be able to find that area's ADRs: an index with an "affected areas" column, pointers in the area `CLAUDE.md` files, and optionally code comments citing an ADR number. If there's an index, decide whether § 71's index generator builds it too
- [ ] An ADR template: number and title; status and date (Proposed, Accepted, Deprecated, Superseded by ADR-N); kind (architecture or process); affected areas or paths; Context; Decision; Consequences; Alternatives considered; links (task section, HLD/LLD, PRs). Coordinate with § 73's templates
- [ ] Rules in `CLAUDE.md` § Architecture Documentation and § Process Decisions, in § 72's concise style:
  - Every new significant decision is an ADR, in the same PR as the change
  - An accepted ADR is never rewritten. A change of decision is a new ADR that supersedes it, and the old one gets only a status update
  - A decision lives in exactly one ADR. Other documents link to it instead of repeating its reasoning
  - Before changing an area, check its ADRs
  - Only significant, hard-to-reverse decisions are ADRs, not every coding choice
- [ ] Document roles: ADRs hold the why; `documentation/ARCHITECTURE.md` describes the system as it is now and links to ADRs; HLDs and LLDs hold one feature's design and link the ADRs they create. Decide whether `documentation/PROCESS.md` does the same for process or is replaced by process ADRs. Update every rule that today says to record decisions in `ARCHITECTURE.md` or `PROCESS.md`: `CLAUDE.md` (§ Architecture Documentation, § Process Decisions and the "Why: see `documentation/PROCESS.md`" lines), `apps/api/CLAUDE.md`, `.github/pull_request_template.md`, `.claude/skills/finish-pr/SKILL.md`, `.claude/skills/harness-review/SKILL.md`, `.claude/hooks/check-tasks.sh`, `.claude/hooks/remind-tasks.sh`, `.github/workflows/pr-checks.yml`, `guidelines/STORE_BEST_PRACTICES.md`, `tasks/README.md`, and the open items in `tasks/TASKS-*.md` that say to record a decision there (e.g. § 71, § 72, § 78 and § 84). `grep -rln "ARCHITECTURE.md\|PROCESS.md" --exclude-dir=node_modules --exclude-dir=done --exclude-dir=.git .` lists them. The user's memory note "Record decisions when settled" names `ARCHITECTURE.md` too; § 86 already trims it
- [ ] Migrate five decisions as examples, each replacing its reasoning in the old file with a link to the ADR: TanStack Query for server data (`ARCHITECTURE.md` § Frontend, `documentation/techDesign/client-data-store/hld.md`); client-generated ids (the same two files); PR per change (`PROCESS.md` § Branch and PR workflow); lint-enforced web layers (`PROCESS.md` § Branch and PR workflow, `apps/web/eslint.config.js` § Layer rules); the three-layer design tokens (`ARCHITECTURE.md` § Frontend). Other decisions move when they're next touched
- [ ] Optional: an `/adr` skill that drafts an ADR from the current discussion, for the user to edit and approve
- [ ] Cover the ADR folder in § 70's path check and in the harness review (`.claude/skills/harness-review/SKILL.md`), and add a harness-review check that looks for decision reasoning repeated outside the ADRs

**Verified by:** the index lists ADR-0001 and the migrated examples; each migrated decision's old location links to its ADR instead of repeating its reasoning; and a new decision made in a later PR lands as an ADR that follows the template.
