## 71. Task files as directories, one file per section (`task-dirs`)

The task system is a tool, not a product: as simple as possible while still letting the user add, prioritise and track tasks. In a team this would be Jira. Today, choosing work can mean reading three whole files (19,950 words on 2026-12-19: `TASKS-BUGS.md` 824, `TASKS-AI-PROCESS.md` 2,593, `TASKS-TECH.md` 16,533; with a bug open, only the first), and archiving means cutting a section out of one file into another.

**Decided (user, 2026-12-19):**

- **Layout.** One directory per category: `tasks/bug/`, `tasks/ai-process/`, `tasks/tech/`, `tasks/feature/`, `tasks/done/`. One file per top-level section, and one per `10.N` bug. A directory with no files (e.g. no open bugs) counts as empty, not as an error.
- **File name.** `p<1|2|3>-<N>-<category>-<slug>.md`, the category being the directory's name, kept so that a file in `done/` still says what kind of work it was. Priority (p1 high, p2 normal, p3 low or deferred) lives only here; within a level, the lower number comes first. Changing it is a `git mv`.
- **Order.** "Do X after Y" is a line in X: `**Blocked by:** § N, § M`. It holds only section or bug numbers; explanations go on the next line.
- **Recurring checks.** Each run is a p1 task with a line `**Not before:** YYYY-MM-DD`. The index hides it until that date, then prints it first, whatever its category. Its last item creates the task for the next run.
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
- [x] Move every active section and bug into its own file, with no content changes; then delete the four active files
- [x] A content-parity script shows each section is identical before and after, and lists every line not carried over (the old files' introductions and the § 10 header). Its output goes in the PR description

**Step 3: content edits**
- [x] Remove the priority suffixes, "Priority order" and "Priority:" lines and "filed out of order" notes; add the "Blocked by" lines
- [x] Turn references that name one of the four active files into `§ N`, in active sections, code comments and docs, and fix the wrong one in `.github/workflows/storybook-pages.yml`. Archived sections stay unchanged
- [x] Reword items this section makes out of date (§ 70, § 73, § 86, § 88), and put the next runtime check's date in § 74's title

**Step 4: rules and tooling**
- [x] `CLAUDE.md` § Task Tracking: run the index script first; shorten the numbering and archiving procedures to a pointer. Update `tasks/README.md`. Both say `TASKS-DONE.md` is a closed archive
- [x] `.claude/hooks/check-tasks.sh` and `remind-tasks.sh`: an unedited rename into `tasks/done/` doesn't count as a task change; ticking the last items and archiving does
- [x] `scripts/tasks/next-task-number.sh`: read the new layout, and both layouts on open PRs' branches
- [x] The `finish-pr` and `harness-review` skills, `.github/pull_request_template.md`, and the file list and allowed old names in `scripts/check-doc-paths.mjs`
- [x] Run the scripts' tests and the consistency check as a CI job (`task-files`)
- [ ] Add the job to the "main: PR checks required" ruleset

- [x] § 74's standing runtime check, which was never ticked, becomes a dated task, § 91. The index and the consistency check read the "Not before" line

**Step 5: record the decision**
- [ ] `documentation/PROCESS.md` § Task tracking: the decision, the entries it supersedes, and the rejected alternatives: keep the single files; a generated index over them; committed `INDEX.md` files kept in sync by CI; priority in a header line. Include the words read to choose work, before and after
- [ ] Archive this section

**Verified by:** the parity script reports identical content; `doc-paths` and the consistency job are green; a throwaway commit with a duplicate section number turns the job red; the index script's output for the live repo matches what the user would pick by hand; and the PR description has the before and after word counts.
