# TempAppName — Process

How work gets done in this repo, and why. The rules themselves live in `AGENTS.md` (imported by `CLAUDE.md`), which every agent session loads, so they're applied while work is being done. This file records the reasoning behind them: what was decided, why, and the alternatives rejected. Read an entry before changing or proposing a change to its rule. Record new process decisions here in the same commit as the rule change. If a decision is superseded, mark it as such rather than deleting it.

Architecture decisions go in `documentation/ARCHITECTURE.md`, not here.

---

## Approval and pacing

**Approval before execution.** The agent plans and discusses until the user explicitly approves execution. It makes no code changes or implementation steps before that, and asks for an explicit confirmation when approval is ambiguous. A commit needs its own approval, which also covers the push and the PR when `/code-review` has no meaningful findings. Rule: `AGENTS.md` § Execution Approval Policy.
- **Why:** the user wants to know the implementation plan and discuss its details before anything is carried out.
- **No approval to open a PR (user, § 72):** a PR changes nothing on `main`, the user reviews and merges it, and it closes in one click, so asking before `gh pr create` only added a round trip after the push had been approved. Commit and push keep their approvals: a commit is the change the user approves, and a push publishes it. (The push part is superseded by the next entry.)
- **A commit's approval covers the push after a clean review (user, 2026-12-27):** the user has already approved the change, a clean `/code-review` doesn't alter it, and the user still reviews the PR before merging, so asking again only added a round trip. A finding is meaningful when it leads to a change on the branch, or when the agent disagrees with it: then the agent shows the findings and the fixes, and asks again before committing or pushing. It also asks when the divergence check finds a commit the user didn't approve for the branch, or new commits on `main` that change the same files, since the push approval no longer gives the user a chance to react. Rejected: keeping a separate approval for every push (the round trip above), and pushing whatever the review finds (the branch would no longer be what the user approved).

**One component at a time, with approval.** Each UI component is built and approved before the next one starts. Rule: `apps/web/AGENTS.md` § Component Implementation Policy.
- **Why:** components are parts of a larger composition, and some are reused across it. Building them step by step keeps the work manageable and lets each piece be settled before others depend on it.

Coding conventions for components (presentational vs page/container, props in and events out, naming) are code guidelines, not process. They live in `apps/web/guidelines/COMPONENT_BEST_PRACTICES.md`.

**`AGENTS.md` is imported into `CLAUDE.md`.** `CLAUDE.md` loads `AGENTS.md` with `@AGENTS.md`. Still in place; superseded in part by "`AGENTS.md` holds the tool-agnostic rules" (§ 72), which moved the component policy into `apps/web/AGENTS.md` after all.
- **Why:** Claude Code loads `CLAUDE.md` files automatically but not `AGENTS.md`. The approval policy was restated in `CLAUDE.md` and so applied, but the component implementation policy existed only in `AGENTS.md`, so a fresh session wouldn't see it. Importing keeps `AGENTS.md` the single source, which other AI tools also read, at the small cost of loading its 15 lines every session.
- **Rejected:**
  - Restating the policy in `CLAUDE.md`. Two copies to keep in sync.
  - Moving it into `apps/web/CLAUDE.md`. It would only load when working in the web app, and tools that read `AGENTS.md` would lose it.

---

## Task tracking

**Tasks live in Markdown files in the repo, not an issue tracker.** All task tracking is in the `tasks/` files below; there is no Jira board or GitHub Issues. `tasks/README.md` says so for anyone browsing the repo. Rule: `tasks/README.md` § Rules.
- **Why:** this is a solo project worked on largely with an AI coding agent. The agent reads and updates the files directly, with no API, credentials or sync, and follows a written read order to choose the next task. Task changes go through review in the same PR as the code they describe, and `§ N` section numbers give code comments, design docs and PRs a stable reference.
- **Rejected:**
  - Jira. The usual choice for team work, but for one contributor its workflow, permissions and board setup are overhead with nothing to coordinate, and the agent would need an integration to read or update it.
  - GitHub Issues. Lighter and next to the code, but task changes would happen outside the PR diff, and the agent would need `gh` calls to read work it can otherwise read as a file.

**Task files live in `tasks/`.** The four task files moved from the repo root into `tasks/`, keeping their names. Rule: `tasks/README.md` § Rules.
- **Why:** the repo is public as a portfolio piece, and on GitHub the root listing showed four task files above the README. In a folder they're out of the way, and the folder's own README explains them.
- **Rejected:** shorter names inside the folder (`tasks/bugs.md` etc.). They read better, but `TASKS-` keeps each file unique in editor quick-open and grep, and kept the move to a plain path-prefix change.
- **Superseded in part** by one file per task section (below): the folder stays, the four files are gone.

**One file per task section, with its priority in the file name.** Each section and each bug is its own file in its category's directory in `tasks/`, named `p<1|2|3>-<N>-<category>-<slug>.md`. Order between sections is a "Blocked by" line, a recurring check is a dated p1 section ("Not before") whose last item creates the next one, and archiving is a `git mv` into `tasks/done/`. `scripts/tasks/task-index.mjs` prints what's ready to start, on demand, and `scripts/tasks/check-tasks-consistency.mjs` checks the format in CI. `tasks/TASKS-DONE.md` and the files that were already in `tasks/done/` keep their form. There's no "Open Issues" list any more: an open issue is a low-priority task, and any decision it needs is an item in it. Rule: `tasks/README.md` § Rules. Decided by the user with § 71.
- **Why:** the task system is a tool, not a product, so it should be as simple as it can be while still letting the user add, prioritise and track tasks (in a team this would be Jira). The single files had grown until choosing a technical task meant reading three of them. Priority was spread over title suffixes, "Priority order" lines and "filed out of order" notes, and archiving meant cutting a section out of one file into another.
- **Words read to choose work and then read the chosen section,** measured on 2026-12-19 (`wc -w`):

  | | Before | After: index + section |
  |---|---|---|
  | A bug is open (the case that day) | 824 | 59 + 217 = 276 |
  | Bugs and AI process are done, so a technical task is next | 19,950 | 138 + 230 = 368 |
- **Rejected:**
  - Keeping the single files. The reading cost and the cut-and-paste archiving stay.
  - A generated index over the single files. It cuts what's read to choose work, but not what's read to open one section, and archiving still isn't a move.
  - An `INDEX.md` per directory, committed and kept in sync by CI. It needs a generator, a CI check and possibly a hook, all to prevent drift that printing the index on demand can't have.
  - Priority in a header line inside the file. A directory listing sorts by number, which can't show priority; the old "filed out of order" notes were there to work around that.
  - Splitting `tasks/TASKS-DONE.md` as well. It's almost never read and no longer grows.
  - A recurring check as an item that's never ticked (§ 74 had one). Its section could never close, so the index would always have stopped at technical work and never reached features.

**Split task files: bugs, then technical work, then features.** Active work is tracked in `tasks/TASKS-BUGS.md` (§ 10 Known Bugs only), `tasks/TASKS-TECH.md` (the goal is not a change users can see: refactors, infrastructure, tooling, docs, quality) and `tasks/TASKS-FEATURES.md` (the goal is a behaviour users see), replacing the single `TASKS.md`. The agent reads them in that order (since extended with the AI process file between bugs and technical work, below) and moves to the next file only when the current one has no open, unblocked items, or when the user asks. A large feature keeps its technical subtasks, unless a technical part blocks other work or is needed by more than one feature; then it becomes its own `tasks/TASKS-TECH.md` section, linked with "Depends on §N". Dependencies between the files are fine in any direction. Section numbers are shared across all the task files (including `tasks/TASKS-DONE.md`) and never renumbered; `CLAUDE.md` gives the command that finds the next free number. Rule: `AGENTS.md` § Task Tracking.
- **Why:** `TASKS.md` had grown to about 1,330 lines (about 55k tokens), and the agent read it every time it chose work. Bugs and technical work come first, so they don't compound and don't block features; splitting by that precedence means the file read first is the one that usually decides the next task. Bugs got their own file because they're few and short (about 40 lines, against about 560 for technical work), so `tasks/TASKS-TECH.md` isn't read at all while bugs are open. Shared numbers keep every existing `§N` reference valid without saying which file holds the section.
- **Rejected:**
  - Per-package task files (engine, API, web). Most sections span packages (e.g. § 55 touches the DB, API, engine and web), so a section would have to be split or duplicated, and the bugs-first precedence isn't per package.
  - Per-feature task files. Most features are a single short section, so a file each adds overhead without saving much reading. Revisit when the first feature with an HLD starts (§ 52, § 53), since those carry an LLD and long checklists.
  - Bugs as a section at the top of `tasks/TASKS-TECH.md`. It reads first anyway, but it means reading the whole technical file (about 23k tokens) to find two bugs.
  - One archive per active file. `tasks/TASKS-DONE.md` stays the single archive; each newly archived section records its type instead (below).
- **Extended by** the AI process file (below), which is read between bugs and technical work.
- **Superseded in part** by one file per task section (above), which the per-feature alternative's "revisit" led to. The categories, their order and the shared numbers stay; each category is now a directory.

**AI process work gets its own file, read after bugs and before technical work.** `tasks/TASKS-AI-PROCESS.md` tracks how the agent and the user work in this repo: agent rule files (`AGENTS.md` and the `CLAUDE.md` files), hooks, skills, PR checks, doc and task templates, and the structure of the task files themselves. Product infrastructure (deployment, analytics, app tooling) stays in `tasks/TASKS-TECH.md`. The read order becomes bugs → AI process → technical → features. Archived AI process sections get a `Type: ai-process` line. Rule: `tasks/README.md` § Rules.
- **Why:** process gaps compound across every later task, the same reasoning that puts bugs first. A missing CI check or a stale rule file affects every PR until it's fixed, so these items shouldn't wait behind refactors in `tasks/TASKS-TECH.md`. The first sections (CI, task-file structure, `AGENTS.md`, templates, path checks) were collected together, and a file of their own keeps them from being read only after the whole technical file.
- **Rejected:**
  - Keeping these items in `tasks/TASKS-TECH.md`. They'd be read in that file's order, after technical work they should come before, and the file is already the largest active one.
  - A section at the top of `tasks/TASKS-TECH.md`. It would be read first, but means opening the whole technical file to read a handful of process items, the same reason bugs got their own file.
- **Superseded in part** by one file per task section (above): the category and its place in the order stay, as `tasks/ai-process/`.

**A section's priority ranks it within its own category.** The priority in a section's file name (before § 71, "high priority" in its title and a file's priority-order line) decides the order of work inside its category. The category order (bugs, then AI process, then technical work, then features) still decides which category is worked first. The one exception is a dated section whose date has come: the index prints it first (§ 71). Rule: `tasks/README.md` § Rules.
- **Why:** the read order already says what kind of work comes first, and why. A label that also ranked a section across files would make every high-priority section a possible exception, which the agent would have to weigh against the other files each time it chose work. Decided (user) when `/code-review` flagged that a high-priority technical section (§ 76) wouldn't be reached before the open AI-process sections.
- **Rejected:** letting "high priority" override the file read order, or moving a high-priority section into an earlier file. When something really can't wait, the user says so, or it's filed as a bug.

**Archive finished sections to `tasks/TASKS-DONE.md`, with their type.** A top-level section moves to `tasks/TASKS-DONE.md`, in numeric order, only when every item in it is checked. A `Type: ai-process`, `Type: tech` or `Type: feature` line goes directly under its heading. No stub is left behind. Rule: `AGENTS.md` § Task Tracking.
- **Why:** moving finished work out keeps the active files a manageable size. Partially done sections stay in full so open items are never hidden in the archive. The type line keeps one archive while still recording which kind of work each section was, which the split files would otherwise lose once a section leaves them.
- **Superseded** by archiving into `tasks/done/` (below): for new sections from § 69 on, and for fixed bugs from § 10.8 on. `tasks/TASKS-DONE.md` keeps what's already in it.

**Archive each finished section into its own file in `tasks/done/`.** From § 69 on, a finished section moves, unchanged, into a new file `tasks/done/<N>-<slug>.md`, with its `Type:` line. Fixed bugs went to `tasks/TASKS-DONE.md` § 10 until § 71 decided how bugs are laid out (since decided, below). The next-number command reads `tasks/done/*.md` too. Rule: `AGENTS.md` § Task Tracking. Decided while finishing § 69, ahead of the rest of § 71.
- **Why:** `tasks/TASKS-DONE.md` was already large, and each archived section made it larger. A file per section has a name that says what it holds, is read on its own when needed, and matches the layout § 71 is moving every section to, so § 71 has less to move.
- **Rejected:** waiting for § 71 to change archiving together with everything else. Every section archived meanwhile would grow the file § 71 sets out to split, and would have to be moved again.
- **File name amended** by the entry below: `<N>-<category>-<slug>.md`.
- **Superseded in part** by one file per task section (above): archiving is now a `git mv` that keeps the file's name, with no `Type:` line. `tasks/TASKS-DONE.md` stays as a closed archive.

**Archive each fixed bug into its own file, and name every archived file by its category too.** From § 10.8 on, a fixed bug's `### 10.N` subsection moves, unchanged, into a new file `tasks/done/10.N-bug-<slug>.md`, with a `Type: bug` line under its heading. Every archived file is named `<N>-<category>-<slug>.md`, the category being `bug`, `ai-process`, `tech` or `feature` and matching its `Type:` line; the two files already in `tasks/done/` (§ 56, § 69) were renamed to match. Rule: `tasks/README.md` § Rules. Decided by the user while archiving § 10.8, ahead of the rest of § 71, which had left the bug layout open.
- **Why:** each fixed bug added to `tasks/TASKS-DONE.md`, the file § 71 sets out to split, for the same reason new sections stopped going there. The category in the name says what kind of work a file holds from a directory listing, without opening it; the number stays first, so files still sort by number.
- **Rejected:** keeping fixed bugs in `tasks/TASKS-DONE.md` § 10 until § 71, which would grow it in the meantime. One archive file for all of § 10, which would grow without limit like `TASKS-DONE.md` and couldn't become a `git mv` per bug. Category in the name only for bugs, which would leave the other files without it.
- **Superseded in part** the same way: a bug is its own file from the start, and its name gains a priority.

**Superseded — archive finished sections to `tasks/TASKS-DONE.md`, leaving a stub.** A top-level `TASKS.md` section moved to `tasks/TASKS-DONE.md` only when every item in it was checked. A one-line stub stayed in its place.
- **Why (at the time):** `TASKS.md` kept growing, so moving finished work out kept it a manageable size. The stub kept section numbers and `§N` references working without opening the archive.
- **Superseded by** the split task files (above). With active work spread over three files, a stub would sit in whichever file the section happened to leave, so finding a number means searching all the files anyway. The archive itself answers "where did § N go", and the shared-number command finds the next free number. Stubs also cost reading tokens in exactly the files read most often: 17 of them were removed in the split.

**Every PR leaves the repo consistent, or the gap tracked.** A PR updates the task files so they describe the repository as it will be once the PR merges. It may leave an inconsistency between docs, or between docs and code, only when a task item records closing it, and it adds that item if none exists. Rule: `AGENTS.md` § Task Tracking. Decided during the § 56 design PR, where the approved HLD contradicted itself and the architecture decision hadn't been recorded.
- **Why:** `main` should always be either consistent or explicit about where it isn't. An untracked gap is found only by whoever happens to trip over it, while a task item is read when work is chosen. Updating the task files in the same PR keeps them a true picture of the repo at every merge, rather than catching up later.
- **Rejected:**
  - Requiring every inconsistency to be fixed in the PR that creates it. Designs and guidelines are legitimately written before the code they describe, so that would force design and implementation into one PR.
  - Noting gaps only in the PR description. PR descriptions aren't read when choosing work, so the gap would be lost after merge.

**The Known Bugs file always exists, and is read first.** `tasks/TASKS-BUGS.md` and its `## 10. Known Bugs` header stay even with no open bugs. Individual fixed bugs still move to `tasks/TASKS-DONE.md` § 10. Rule: `tasks/README.md` § Rules. Before the split, this was a section of `TASKS.md` that was never archived, with the bugs-first priority stated at the top of that file.
- **Why:** bugs are fixed early so they don't compound, which makes them high priority. The file is the standing place new bugs are filed, so it has to exist and be findable even when empty.
- **Superseded** by one file per task section (above). Bugs still come first, but with none open `tasks/bug/` doesn't exist, since git doesn't keep empty directories; the scripts treat that as no bugs.

**New section and bug numbers come from a script that counts open PRs too.** `scripts/tasks/next-task-number.sh section` or `bug` prints the next free number, counting the working tree and every remote branch. Rule: `tasks/README.md` § Rules. Added by the second harness review.
- **Why:** the rule was an `awk` command for sections and prose for bugs, and both only saw the current branch. With two PRs open at once, the next number on `main` can already be taken on the other PR's branch, and a number used twice is costly to untangle after a merge. In one session the agent gave a bug a number already taken on `main` (§ 10.12) and had to check an open PR's branch by hand to avoid reusing § 85.
- **Rejected:** a check at push or in CI that fails on a duplicate. The duplicate would be found only after the work was written around the number. Also rejected: keeping the `awk` command and adding "check open PRs" to the prose, which still depends on remembering.
- **Since § 71,** CI also fails on a duplicate. The script still prevents most of them before the work is written; the check catches what it can't, such as a number typed by hand.

---

## Branch and PR workflow

**PR per change.** Every change reaches `main` through a GitHub PR from a short-lived branch, even with a single contributor. The user reviews and merges on GitHub, and the agent never merges. Rule: `AGENTS.md` § Branch Workflow. Moved from `documentation/ARCHITECTURE.md` § Development Workflow.
- **Why:** the PR, filled in from `.github/pull_request_template.md` (a summary, why, what changed, how it was verified, how AI was used), is the reviewable record linking plan → implementation → review.
- **Rejected:** fast-forward merges pushed straight to `main`. That's less ceremony for a solo project, but it leaves no review record. Before this change, local commits accumulated on `main` and were pushed in batches, so one push could publish several older commits along with the intended change.

**"How AI was used" describes prompts, it doesn't quote them.** The PR section names what was asked and what the user reviewed or decided, rather than pasting the prompts verbatim. Corrections the user made, including to the PR description itself, are listed separately from slips the agent caught and fixed on its own. Rule: `guidelines/FINISHING_A_BRANCH.md` § PR, and the section's comment in `.github/pull_request_template.md`.
- **Why:** prompts are written conversationally, with typos and shorthand. Quoted word for word in a public PR, they read as off-the-cuff rather than directed. What a reviewer needs from the section is the author's direction and judgement, which the quotes hide. Keeping the two kinds of correction apart stops the author's own corrections being lost behind "nothing needed correcting".
- **Rejected:** verbatim prompts (the first version of PR #14's section). Exact, but noisy, and they don't show which decisions were the author's.

**"How AI was used" lists only what changed the PR, briefly.** Each entry is one short line for an interaction that changed the PR: a correction, a decision or a request. Questions the author asks to understand the code are left out, even when the answer was long. Rule: `guidelines/FINISHING_A_BRANCH.md` § PR, and the template comment. Decided at PR #22's review, where the section had grown into a paragraph per review round, including questions that changed nothing.
- **Why:** the author asks questions during review to learn the ideas as they're used. Recording each one turns learning into a log, and buries the corrections the section is for.
- **Rejected:** recording every review question as context for the decisions. That makes the section longer without telling the reader what changed.

**`/finish-pr` finalizes a PR.** The `/finish-pr` skill (`.claude/skills/finish-pr/SKILL.md`) checks an open PR for merge readiness, or runs the post-merge cleanup. The steps before the PR (task files, the user's feedback, `/code-review`, the running-app check, the divergence check, push, PR) are the agent's own, in `guidelines/FINISHING_A_BRANCH.md`.
- **Why:** finishing a PR was a manual, repeated sequence. Pointing to the steps rather than copying them keeps one source of truth.
- **The steps before the PR have their own guide (user, fourth harness review):** § 72 had moved them from `CLAUDE.md` into the skill, but the user runs `/finish-pr` only once a PR exists, to clean up after the merge. Rejected: a second skill, whose description would load in every session, and putting the steps back in `CLAUDE.md`, for the same cost.

**`/code-review` runs before the push.** After the task-file commit and before pushing, the branch is reviewed with `/code-review`, and its findings are fixed or raised with the user. Rule: `guidelines/FINISHING_A_BRANCH.md` § Review. Added during § 56, after the user found in PR review that `data/contexts.ts` held a palette-named constant and a copy of the server's `slideIndex` rule, which didn't belong in the store.
- **Why:** checks come in two kinds. Import direction can be linted, so it now is (`apps/web/eslint.config.js` § Layer rules, blocked at commit by the lint hook). Whether a concept is display or domain is a judgment, so it needs a written rule (`apps/web/AGENTS.md` § Layers) and a review against it. Doing that review before the push catches the issue before the user's PR review, when fixing it doesn't add review rounds.
- **Rejected:** a hook that blocks the push until a review has run. A hook can't tell whether a review happened or whether its findings were dealt with, so it would only check that a command was typed. Also rejected: relying on the user's PR review alone, which is where this case was caught, one step too late.

**A PR opens with a short summary and says whether it was tried in the running app.** Every PR description starts with a "Summary" section of 2–3 lines (what changed, how it was verified, known gaps). "How I verified it" has a required line, "Tried in the running app", answered yes with what was checked, or no with the reason. For a change to `apps/web`, or to API behaviour the UI shows, the agent goes through the changed flows in the app at a phone and a desktop width before the push. Rule: `guidelines/FINISHING_A_BRANCH.md` § Running app, and `.claude/skills/finish-pr/SKILL.md` § 2 (a1). Decided in § 78.
- **Why:** PRs #22 and #23 weren't tried in the running app and said so only in passing, which was easy to miss, so § 76 has to do that check later. A required line makes skipping it a visible decision, and the summary puts known gaps where the reviewer starts reading.
- **The user's part stays:** the review on GitHub is the final check, and Storybook review is the user's own.
- **A "Summary" heading** rather than unheaded opening lines, because `/finish-pr` checks the description by its headings.
- **A throwaway database** for the check, because the API can't delete a context, so test contexts would stay in the user's dev database.
- **Screenshots are shown to the user in the session,** not attached to the PR: `gh` can't upload images to a description, and committing them would leave files in the repo that go out of date.
- **Rejected:**
  - Requiring "yes" for every PR. A docs-only change has nothing to try.
  - A CI check on the description. It could tell that the line is there, not that the check was done, and `/finish-pr` already reads the whole description.

**A merged branch is force-deleted after comparing its last commit with the PR's.** `/finish-pr` deletes the local branch with `git branch -D` once its tip is the PR's last commit, and otherwise stops and asks. Rule: `.claude/skills/finish-pr/SKILL.md` § 3. Added by the third harness review.
- **Why:** PRs are merged by rebase, so `main` gets new commits and git doesn't see the branch as merged. Comparing the commits proves everything on the branch was in the PR, whichever way it was merged.
- **Rejected:** comparing the branch's files with `main`. They differ as soon as another PR merges.

---

## Hooks

**Task files: a reminder at commit, a block at push.** A `git commit` PreToolUse hook (`.claude/hooks/remind-at-commit.sh`) only reminds the agent to check the task files, and since § 98 the user's feedback (§ Documentation). A `git push` PreToolUse hook (`.claude/hooks/check-tasks.sh`) blocks with exit 2 when none of the outgoing commits (`origin/main..HEAD`) change a task file in `tasks/` and no commit message opts out with a `Tasks: none — <reason>` line. An unedited move into `tasks/done/` doesn't count, since it only tidies up; ticking the last items and archiving in the same PR is an edited move, and does (§ 71). Rule: `AGENTS.md` § Task Tracking. Moved from `documentation/ARCHITECTURE.md` § Development Workflow; before the split task files, both hooks checked `TASKS.md`.
- **Why:** push is the right granularity. A branch is the unit of work, and it needs a task-file update once, not in every commit.
- **Rejected:** blocking at commit. Intermediate commits (WIP, refactors, fixups) legitimately don't touch the task files, so a commit-level block would mostly produce false positives and train opt-out habits.
- **Known gap, accepted:** the hook checks the whole branch (`origin/main..HEAD`), so after the first push, an early task-file change or a `Tasks: none` line lets later pushes to the same PR through. A check or a non-blocking reminder for those pushes was considered and declined: most of them are review fixes, so it would bring back the false positives that ruled out a block at commit. `/finish-pr` § c already audits, before the merge, that the task change reflects the PR's work and that a `Tasks: none` reason is still accurate.

**Web lint: a block at commit.** A `git commit` PreToolUse hook (`.claude/hooks/check-web-lint.sh`) runs `npm run lint -w @priori/web` whenever `apps/web` has changes (staged or not, so `git commit -a` is covered) and blocks with exit 2 if it fails. The lint script runs eslint with `--max-warnings 0`, so warnings block too, and stylelint on every CSS file in `src/` except `tokens.css` (since the fourth harness review; before, only `*.module.css`). It lints the working tree, not the staged snapshot; accepted, since the whole tree must pass before the work is complete anyway. Rule: `apps/web/AGENTS.md` § Lint must pass. Added with `tasks/TASKS-DONE.md` § 10.7, after lint had silently drifted to 22 errors on `main`.
- **Why:** a written rule alone had already failed once, so enforcement mustn't depend on remembering. There's no CI planned to do it instead. Unlike the task-file check, every commit should pass lint, including intermediate ones, so a commit-level block doesn't produce false positives. Catching a failure before the commit also avoids follow-up fixup commits. Lint takes a few seconds, and commits that don't touch `apps/web` skip it.
- **Rejected:** blocking at push. It would let lint failures into the branch history and push the fix into extra commits. Also rejected: waiting for CI (§ 38), because no CI is planned. Also rejected: allowing warnings. Warnings that are allowed pile up, and this cleanup brought them to zero anyway.
- **Superseded in part:** the "no CI planned" reasoning above. Since § 69, CI runs lint on every PR (§ CI below) and is the source of truth. The hook stays, as fast feedback before the commit.

**API typecheck: a block at commit.** A `git commit` PreToolUse hook (`.claude/hooks/check-api-typecheck.sh`) runs `npm run typecheck -w @priori/api` whenever `apps/api` or `packages/engine` has changes (the API imports the engine's source directly), and blocks with exit 2 if it fails. Like the web lint hook, it checks the working tree. Rule: `apps/api/AGENTS.md` § Type Checking. Added by the second harness review.
- **Why:** the rule ("run it before committing") was prose. `tsx` and Vitest strip types without checking them, so a type error passes the tests and runs in dev; CI catches it, but only after the push. The typecheck takes about a second, and commits that touch neither folder skip it.
- **Rejected:** relying on CI alone, which turns a quick local fix into a red PR check and a fixup commit.

**Branch names: a block at push.** A `git push` PreToolUse hook (`.claude/hooks/check-branch-name.sh`) blocks the push when the current branch isn't `<type>/<short-description>`, with `<type>` one of `feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `ci` (the types past PRs used, plus `test` and `ci`) and a lowercase hyphenated description. It skips `main` and a detached HEAD. Rule: `AGENTS.md` § Branch Workflow. Added by the first harness review (§ 83).
- **Why:** the rule was prose with three examples in an always-loaded file. A check holds it without depending on memory, and the error message lists the types, so the prose shrinks to one line.
- **Rejected:** checking at commit (a branch is named once, and push is when the name becomes visible). Also rejected: adding the check to `check-tasks.sh`, which would mix two unrelated reasons for a block in one script.

**Each hook checks the real command itself.** The hooks keep their `"if"` filters (`Bash(git commit*)`, `Bash(git push*)`) in `.claude/settings.json`, and each script also reads the command from its JSON input and exits at once unless it runs `git commit` or `git push` (`.claude/hooks/lib/runs-git.sh`, with `jq`). The task-file reminder moved from an inline `echo` into `.claude/hooks/remind-at-commit.sh` for this.
- **Why:** the `"if"` filter doesn't hold for every command. A command with a shell expansion (`$?`, `$(...)`, a heredoc) can't be matched statically, so Claude Code runs the hook anyway. Checked in a session: `echo one; echo two` ran no hook, `true; echo exit $?` ran both commit hooks. So the lint hook ran a full lint on ordinary commands, and blocked one that wasn't a commit while lint was failing mid-work. The push hook could block any such command on a branch with no task-file change yet.
- **The match errs towards running the check:** any `git [-C <dir>] commit` or `git push` in the command counts, even inside a chain or quoted text, and missing input (or a missing `jq`) runs the check. A false match costs one check, the old behaviour; a missed commit would skip the block.
- **Rejected:** dropping the `"if"` filters and relying on the scripts alone. It works, but every Bash call would start the scripts, where the filters still skip most calls before any script runs. Also rejected: avoiding expansions in agent commands. It depends on remembering, which is what the hooks exist to replace.

---

## CI

**PR checks run in GitHub Actions, and CI is the source of truth.** `.github/workflows/pr-checks.yml` runs on every PR to `main`, with one job per package: `engine` (typecheck, tests with the coverage thresholds), `api` (typecheck, tests against a Postgres service container) and `web` (lint, build, tests), plus `doc-paths` and `task-files` (below). The Claude Code hooks stay as fast local feedback. Node comes from `.nvmrc`, which both workflows read. Added with § 69.
- **Why:** lint was enforced only by a Claude Code hook, and tests and typechecks weren't enforced anywhere, so whether checks ran depended on which tool made the commit. CI runs the same checks whoever made it.
- **One job per package** because each job shows on the PR as its own named check, the jobs run in parallel, and a failure in one package doesn't hide the results of the others. Required checks are matched by job name, so the names must stay unique and stable.
- **The engine's coverage thresholds run in CI** (fourth harness review): its guide said they were enforced, but CI ran the tests without coverage.
- **Rejected:** one job running every check (a single check on the PR, run serially, stopping at the first failure). Also rejected: relying on the local hooks alone, since only Claude Code sessions run them.

**Paths in the agent docs are checked in CI.** The `doc-paths` job runs `scripts/check-doc-paths.mjs`, which fails when a backticked path in `AGENTS.md`, a `CLAUDE.md`, this file, `guidelines/` (the root one or an area's), `tasks/README.md`, `.claude/skills/` or `.github/pull_request_template.md` doesn't exist. A path written from the repo root must match exactly; a shortened one (`routes/tasks.ts`) may match the end of any real path. Names that are missing on purpose are listed in the script, per doc. Added with § 70. Since the fourth harness review it also fails when a `<file>.md § <Section>` pointer, in these docs or in a comment of a hook, script, workflow or lint config, names a section that file doesn't have.
- **Why:** these docs are the agent's instructions, so a stale path sends it to the wrong place. That already needed one cleanup (commit 2811b98), and § 71 and § 72 move many of the files the docs name.
- **Known gaps, accepted:** a stale shortened path passes while another file has the same name, and fenced code blocks aren't checked. The check says a file or section exists, not that what the doc says about it is true.
- **Rejected:** a `git commit` hook running the same check. CI already stops a stale path before the merge, and a hook would have to run on every commit, since most stale paths come from renaming a code file without touching the docs. Reconsider if this job often fails on PRs. Also rejected: requiring full paths everywhere, which would lengthen the docs loaded into every session.

**The task files are checked in CI.** The `task-files` job runs the tests of the scripts in `scripts/tasks/`, then `scripts/tasks/check-tasks-consistency.mjs`, which fails when a file name, heading, "Blocked by" or "Not before" line can't be read, a number is used twice, a blocker doesn't exist, a "Blocked by" line has no explanation on the next line, sections block each other in a loop, or a section is finished outside `tasks/done/` or unfinished inside it. Added with § 71. The explanation check was added after the format change turned several "comes after" priority notes into blockers that nothing depended on (§ 88 was blocked by three product sections for no reason).
- **Why:** the task index relies on the format, and a mistake in it hides work instead of failing visibly.
- **Rejected:** a commit hook running the same check. CI stops a mistake before the merge, and the index itself refuses to run on a format it can't read.

**CI is free only while the repo is public.** The jobs use standard GitHub-hosted runners (`ubuntu-latest`), which are free and unlimited for public repos. Larger runners and paid services aren't used.
- **Why:** CI uses free tools only (user decision).
- **Revisit if the repo goes private:** private repos draw on the account's limited free Actions minutes.

**Only GitHub's own actions (`actions/*`), pinned to a major version.** Workflows use `actions/checkout`, `actions/setup-node` and the Pages actions, at a major tag such as `@v7`.
- **Why:** an action runs inside the job with the job's token and access to the repo. A third-party action means trusting another publisher with that. GitHub's own actions add no trust beyond the platform the workflows already run on.
- **Rejected:** pinning to a commit SHA. It's the strongest pin, since a tag can be moved, but for GitHub's own actions it guards against the platform itself, and every update becomes a SHA change. If a third-party action is ever needed, pin that one to a SHA.

**`main` requires a PR and the five checks, with no bypass.** A ruleset, "main: PR checks required", requires a pull request (with no approving review, since there's one contributor) and the `engine`, `api`, `web`, `doc-paths` (added with § 70) and `task-files` (added with § 71) checks for every change to `main`. It also blocks deleting `main` and force-pushing to it. Nobody can bypass it, admins included. Required checks are matched by job name, so a new CI job blocks merges only once it's added to the ruleset. "Require branches to be up to date before merging" is off. It replaced an earlier ruleset, "protect main branch" (no deletion, force-push or creation of `main`, with a bypass for deploy keys), which it made redundant: the new ruleset blocks deletion and force-pushes too, the repo has no deploy keys, and "no creation" could only matter after a deletion. Decided with § 69.
- **Why:** the checks only protect `main` if a red check stops the merge. Requiring a PR enforces the rule in `AGENTS.md` § Branch Workflow that every change lands through one. Without a bypass, a red check gets fixed rather than skipped. In a real emergency the admin can still edit the ruleset, and that change is visible.
- **A ruleset rather than a classic branch protection rule:** rulesets are GitHub's newer mechanism, can be read by anyone on a public repo, and can be exported as JSON.
- **"Up to date" is off:** with it on, every PR must be rebased and re-tested whenever `main` moves. With one contributor and few PRs open at once, that's mostly churn. Each run already tests the PR merged with `main` as it was at the PR's last push.
- **Rejected:** an admin bypass for PRs. It keeps an escape hatch, but the checks would then bind only contributors other than the owner, who is the only one. Also rejected: keeping both rulesets. They worked together, but two rulesets with overlapping rules make it harder to see what `main` enforces.
- **To watch:** GitHub set `require_extra_approval_for_unattributed_changes` on the ruleset by default, and its docs don't describe it. Our own PRs show as mergeable with it on. If a Dependabot PR (§ 74) is blocked waiting for an approval, this setting is the first suspect.

---

## Documentation

**Architecture and process decisions are recorded separately.** Architecture decisions go in `documentation/ARCHITECTURE.md`, process decisions in this file, each in the same commit as the decision. Rule: `AGENTS.md` § Architecture Documentation and § Process Decisions.
- **Why:** `ARCHITECTURE.md` describes the system. Process rules (how work is tracked, reviewed and merged) don't belong in it.
- **Rejected:**
  - Keeping process decisions in `ARCHITECTURE.md`. It mixes two audiences and topics.
  - Moving the rules themselves out of `AGENTS.md` and `CLAUDE.md` into this file. They are loaded into every agent session and other files aren't, so the rules stay there. This file holds only the reasoning, which is needed when a rule is being changed.
  - Importing this file into `CLAUDE.md` (`@documentation/PROCESS.md`). That would load the reasoning into every session, when it's only needed for process changes.

**`AGENTS.md` holds the tool-agnostic rules.** The root `AGENTS.md` starts with a table of where things live and what to read for which kind of task, then holds every rule that isn't specific to Claude Code. The root `CLAUDE.md` is `@AGENTS.md` plus the Claude-only parts: hooks and `/finish-pr`. Each area has an `AGENTS.md` with its rules, imported by the `CLAUDE.md` next to it, which adds only Claude-only lines. Rule: `AGENTS.md`, `CLAUDE.md` and the area files. Decided in § 72.
- **Why:** portability. Tools that read only `AGENTS.md` missed task tracking, the branch workflow, the HLD → LLD rule and the decision logs. This is not what saves context: `CLAUDE.md` imports `AGENTS.md`, and an imported file loads with the file that imports it.
- **Cursor isn't one of these tools:** the user runs it only as an IDE, to review uncommitted changes, so no `.cursor/` files or Cursor rules belong in the repo.
- **Area rules:** nested `AGENTS.md` files are read by tools that support them, and Claude Code still loads them with the area `CLAUDE.md`. Chosen by the user.
- **Rejected:**
  - Area guides as `CLAUDE.md` only, reached by a pointer in the root table. Other tools would see area rules only by following it.
  - An area `AGENTS.md` that is a symlink to or a copy of `CLAUDE.md`. Other tools don't follow `@` imports: a symlink shows them Claude-only text, and a copy drifts.

**A guideline lives in the area it applies to.** A guide for one area sits in that area's `guidelines/` folder (`apps/web/guidelines/` holds the component and store guides); one that several areas share sits in the root `guidelines/` (`guidelines/NAMING.md`). Rule: `AGENTS.md` § Where things live. Decided by the user after § 72.
- **Why:** the area `AGENTS.md` files already hold each area's rules, so its longer guides belong next to them, where someone working in that area looks. It doesn't change what gets loaded: guides are still read only when a rule points to them.
- **The store guide is in `apps/web`** although the API follows its § 8 (the create contract): the rest of it is about the web client, and the API files link to that section.
- **Rejected:** moving `guidelines/NAMING.md` too. Its rules cover all code, and one of them (an entity has one name in every layer) spans the database, API and web.

**Always-loaded rules: delete, then check, then on demand, then keep, concisely.** A rule in the root `AGENTS.md` or `CLAUDE.md` is first deleted if it's no longer true or a sensor whose message explains it enforces it; else it becomes an automatic check if one is cheap; else it moves on demand (an area `AGENTS.md`, a skill or a linked doc) if it applies to one area or one moment; only then is it kept, written as one rule per bullet, without reasoning (which lives here), with examples only where a rule is ambiguous without one. Rule: `AGENTS.md` § Process Decisions; `/harness-review` check 1 applies it at every review. Decided in § 72, which cut the two files from 2,358 to 909 words against a 1,500-word budget.
- **Why:** both files load in every session, so each word costs context everywhere, and long files dilute the rules that matter. Moving text between the two files saves nothing.
- **Rejected:** keeping the reasoning next to each rule. It is needed only when a rule changes, and this file already holds it.

**Design docs get a linked task.** A new design doc under `documentation/techDesign/<topic>/` gets a task section in the same change. The section links to the doc, and the doc names its section (its number, since § 73) near the top. Rule: `AGENTS.md` § Task Tracking.
- **Why:** a design that no task points to is easily forgotten, and a task without its design loses the decisions behind it. Linking both ways means each can be found from the other. When the rule was applied to the existing designs, it showed that the user-provisioning plan had been archived as done but never implemented (§ 54).

**Design docs and task sections start from templates.** `documentation/templates/` holds `hld.md`, `lld.md` and `task-section.md`. A design doc opens, under its title, with the fixed lines `Tracked in: § N` (or several: `§ N, § M`) and `Status: draft` or `Status: approved`, with a blank line between them so that they don't render as one, and ends with "Verified by". Rule: `AGENTS.md` § Task Tracking. Decided in § 73.
- **Why:** the existing design docs each stated their section and status differently, and one named no section, so neither could be searched for. The status line shows whether the approval that implementation waits for has been given.
- **Two kinds of related task (user):** "Tracked in" lists every section that builds part of the design, and a "Follow-up tasks" section lists the ones the design led to that aren't part of it. Kept apart, they show which sections must finish before the design is fully built. Neither says whether a task is done, since the task files show that.
- **Existing docs got the two lines only,** plus the follow-up list in the AI task input HLD, whose follow-ups were already known. Their other sections weren't renamed or added to match the template, since the designs are settled. The client data store docs already said they were approved. For the other four, the approval is inferred: the user reviewed and merged the two AI designs (PR #5), the task-list delete is built and approved (§ 29), and § 34 treats the user-provisioning plan as settled.
- **Checked in CI (§ 98):** `scripts/check-design-docs.mjs`, in the `doc-paths` job, fails when a design doc doesn't open with the two lines or names a section that doesn't exist. § 73 first left this out because there are few design docs; the user approved it, since a cheap check comes before a guide.
- **Rejected:**
  - One section on the "Tracked in" line, with the rest in the text. The client data store is built in five sections, so a search would miss four.
  - Templates inside `documentation/techDesign/`. A search over the design docs would match them.
  - The task template inside `tasks/`. The task scripts treat every file there except the README as a task section.

**HLD, then LLD, then implementation.** Design docs are either `hld.md` (high-level design: decisions, flow, and which components, endpoints and tables are reused, extended or added) or `lld.md` (low-level design: API signatures, data objects, DB table structures, UI components). When a task attached to an HLD is started, its first step is writing the LLD and getting it approved; implementation waits for that approval. Rule: `AGENTS.md` § Task Tracking.
- **Why:** an HLD settles direction but leaves the details open. Writing and approving the LLD first means the user sees and discusses those details before anything is built, which is the same reason as approval before execution (§ Approval and pacing). Separate file names also say what level of detail a doc has, which a generic `design.md` didn't.
- **Rejected:** going straight from an HLD to implementation. The details would be decided while coding, without review.

**The harness is reviewed periodically.** `/harness-review` (`.claude/skills/harness-review/SKILL.md`) lists recommended changes to the agent's rules, from eight checks: the always-loaded files against a 1,500-word budget, rules an automatic check enforces or could enforce, rules the agent keeps breaking, duplicates and contradictions, rules kept in memory, stale references, rules written for a one-off problem, and process steps that are being skipped (added with § 98). It changes nothing itself: the user decides on each recommendation, and the accepted ones land as a normal PR. Each recommendation estimates its effect on the context every session loads, and the review PR reports the measured effect per item and in total. It adds one row to `.claude/skills/harness-review/context-size.md`, the only record kept between reviews, to show the trend. What a review teaches about what to recommend goes into the skill's own text. A review is due monthly or after 10 PRs merged since the last review's own PR, and `/finish-pr` says so after a merge, saying nothing about it otherwise (the user's choice, at the second review). Added with § 83.
- **Why:** every agent slip adds a guide or a sensor, and nothing removed them. The always-loaded guides cost context in every session, and stale or duplicated rules make the agent worse.
- **A report, not edits:** every rule change already goes through the user's approval, so the skill proposes and the user picks. (The one exception, cheap checks added from review feedback, is the next entry.)
- **Rules into checks, but not all the way:** a sensor saves context in every session but only catches a mistake after it's made. A rule with a sensor keeps one line in the guide, and full guidance stays for rules that shape a design choice (the skill's § Balance).
- **Measured:** each review states its estimated and real effect on the always-loaded word count, so its value shows as a percentage change in the context every session starts with.
- **Nothing stays in the user's memory but the rule that says so (user, fourth review):** memory is invisible to other tools and machines and can't be checked by `/code-review`. The other nine notes moved into the repo files that own them; the ones about working with the user are in `AGENTS.md` § Working with the user. Rejected: a second memory note to enforce the first, which would repeat it. The skill's check 5 enforces it.
- **No run log:** a log of each run's decisions and lessons would grow and have to be read every time. Each run stands on its own; a lasting lesson is written into the skill, and only the context size is tracked between runs. The cost: a rejected recommendation may come back in a later run, unless the rejection became a rule in the skill.
- **Rejected:**
  - Reviewing only when a problem shows. Stale rules make the agent worse before anyone notices.
  - A CI check on the word count alone. It enforces size, not staleness or duplication.
  - Trimming a guide only when its sensor is added. That covers only part of one of the checks.
  - A scheduled cloud agent that opens the PRs itself. Each rule change needs the user's approval anyway, so a report is enough.

**Review feedback becomes a principle and a guard.** After each piece of the user's review feedback that asks for a change, the agent states the principle in one general sentence, checks whether a rule or check already covers it, picks the cheapest fix (an automatic check, then a guide loaded on demand, then the always-loaded files), and lands it in the same PR or as a task item. A cheap automatic check is added without asking, and the user is told in the same turn; a costly check and every guide wait for the user's approval. Each correction in "How AI was used" ends with its outcome (`→ check:`, `→ guide:`, `→ rule:` for an existing rule broken with nothing added, `→ task § N`, `→ one-off`). Rule: `.claude/skills/learn-from-feedback/SKILL.md`, with the approval exception in `AGENTS.md`. Added with § 95.
- **Why:** the harness review catches a repeated mistake only after it has reached the user more than once. Fixing the cause when the feedback is given means it shouldn't recur at all; the review stays the second line, for what this misses.
- **A check on first feedback, without asking:** a cheap check costs no context, is easy to revert, and the user sees it in the same turn and in the PR. A costly one (a dependency, a slow step, CI or ruleset changes, false alarms) is the user's call. This is the one exception to "every rule change goes through the user's approval" above.
- **Guides still need a check's backup and the user's approval:** a check only catches a mistake after it's made, so a principle that shapes a design choice also gets a one-line guide, which the user approves like any guide.
- **Coverage by grep, not by reading:** the coverage check greps the checks and guides with a few phrasings and reads only what matches, so it doesn't load `ARCHITECTURE.md` or this file whole. A duplicate it misses is caught by the harness review's duplicates check.
- **Outcome tags instead of a log:** the review already reads "How AI was used", so the tags let it skip fixed corrections, still count repeated breaches of a rule nothing was added for, count checks added from feedback, and spot a fix that didn't work, with no new file kept between runs.
- **Rejected:**
  - Asking before every fix, checks included. It slows the PR for changes that are cheap to undo.
  - A check only once a rule is broken twice (the harness review's threshold). The first repeat would reach the user before the guard exists.
  - A separate log of fixes from feedback. It would grow, and the PR descriptions already hold the information.
  - A standalone ~30-word exception paragraph in `AGENTS.md`. The always-loaded files are over their 1,500-word budget; a clause on the existing approval line is enough, and the details live in the skill.

**The feedback steps are prompted, and shown to the user.** The commit reminder asks whether the user's feedback since the previous commit went through the `learn-from-feedback` skill. Before the review, the agent shows the user a table: each piece of feedback, its principle, the rule or check that already covers it, and the guard. A `→ guide:` tag counts only for a guide that prevents the same mistake elsewhere. Rule: `guidelines/FINISHING_A_BRANCH.md` § Feedback and `.claude/skills/learn-from-feedback/SKILL.md`. Decided in § 98.
- **Why:** after § 95, PRs were tagged but the skill was never run, and no user correction led to a check. The skill depended on the agent noticing that a message was feedback, and the audit only looked for a tag, so skipped steps left no trace.
- **The table is the safeguard, the hook only a prompt:** a script can't tell whether the thinking was done, but the user can see an empty or weak row.
- **Rejected:**
  - A hook that blocks the push until the skill has run. It could only check that the skill was started, and would block branches that had no feedback.
  - A reminder after every user message. Most messages aren't feedback, and a constant reminder gets ignored.
  - An always-loaded rule in `AGENTS.md`. It costs context in every session and would depend on memory, as the skill did.
