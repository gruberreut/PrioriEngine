# Bugs

Known bugs. When choosing what to work on, read this file first: open bugs come before everything in `TASKS-AI-PROCESS.md`, `TASKS-TECH.md` and `TASKS-FEATURES.md` (see `CLAUDE.md` § Task Tracking). This file always exists, even with no open bugs, because it's where new bugs are filed. Each fixed bug moves to its own file in `done/` (`10.N-bug-<slug>.md`).

---

## 10. Known Bugs (`known-bugs`)

Per-user decision: this section (and this file) stays even when its list is empty, rather than being archived away like other fully-completed sections — it's the standing place new bugs get filed. An individual bug still moves to its own file in `done/` once fixed; only the section title itself is exempt from archiving. See the note at the top of this file: known bugs come first.

Resolved bugs are in `done/` from § 10.8 on (`10.N-bug-<slug>.md`), and earlier ones in `TASKS-DONE.md` § 10.

### 10.9 Ranking returns tasks longer than the available time

Moved from the Open Issues list in `TASKS-FEATURES.md` at the user's request. Found by reading the code, not yet reproduced in a test.

When ranking with an available time (e.g. 10 minutes), tasks whose duration exceeds it are still returned. `ranker.ts` only scores the fit (`durationBase` is `2` within budget, `-2` over it); nothing excludes an over-budget task, so it can still rank in the top results when its other scores are high.

Decided by the user (2026-12-07):

- **Duration groups.** Each task falls into one group by comparing its duration with the available time: it matches when they're equal, and is otherwise shorter or longer. A match is exact equality because the app offers the same four options (10, 20, 30, 60) for the available time and a task's duration, so the user gets tasks of exactly the length they chose. The engine still compares plain numbers and doesn't know the picker's options.
- **Fill order.** Results take matching tasks first; if there aren't enough to reach the limit (3 by default), shorter tasks fill the remaining places, then longer ones. Shorter comes before longer because the user knows how much time and attention they have, and getting more than they can manage is worse than getting less. Order within each group stays as scored today; it matters little in a list of three.
- **Longer tasks are kept, not excluded.** They only pad the results when there aren't enough matching and shorter tasks.
- **Each result says its group**, so the app can later show when a task isn't the length the user chose. The display (design and build) is a later feature, § 81 in `TASKS-FEATURES.md`.
- **Rejected:** a match as "longer than half the available time, up to all of it", which would show tasks of a different length than the user chose (e.g. 20 for 30); a match as "the same picker option", which would make the engine depend on the app's list of options; and the current single "fits / exceeds" score, which treats a 5-minute and a 55-minute task the same for 60 minutes.
- **Priority-1 tasks follow the duration groups** like any other task, for now: one that's shorter or longer than the time chosen ranks below every exact match, and is left out when there are enough of them. When one is shown, it gets a display that draws the user's attention: § 82 in `TASKS-FEATURES.md`.
- **Known limit:** a task whose duration isn't one of the picker's options (e.g. 25, from the CLI, seeded data or future AI task input, § 53) never matches, and only appears as padding.

- [ ] Write a failing test in `packages/engine/test/ranker.test.ts`: with enough matching tasks, a longer task with otherwise high scores isn't returned
- [ ] Group tasks by duration in `ranker.ts` and fill the results in the order above; the current `durationBase` (+2 / −2) score goes, since the groups replace it. Tests for each group, the fill order, and a limit larger than the matching tasks
- [ ] Add the group to each ranked result (name chosen during the fix) and to the `--explain` output; document it on `RankedTaskSummary` in `apps/api/openapi.yaml`
- [ ] Record the decisions above in `documentation/ARCHITECTURE.md` (Engine Pipeline, Stage 3), replacing the Duration fit row

### 10.10 `npm audit` reports 34 vulnerabilities, 5 critical

Found while aligning Node in PR #25 (§ 69); the same 34 are on `main`. § 74's policy handles security updates like bugs, without a cooldown. Critical: `vitest`, `@vitest/coverage-v8`, `storybook` and their dependencies `tinypool` and `cross-spawn`. High (10), including `drizzle-orm` (fix in 0.45.4), `react-router-dom`, `vite` and the indirect `zod`. Most are development tools; the runtime dependencies among them are `drizzle-orm` (API) and `react-router-dom` (web).

- [ ] For each critical and high finding, check whether the vulnerable code path is reachable here (a dev-only tool, the API, or the shipped web app), and record it
- [ ] Upgrade under § 74's policy: patch and minor fixes together in one PR, each major (if `npm audit` offers only a major) in its own PR
- [ ] `npm audit` reports no critical or high findings, or each remaining one is recorded here with why it's accepted

### 10.11 `slideIndex` sticks at 0 after the first 8 contexts

Found by an external review of the § 56 / § 69 work, by reading the code (not yet reproduced in a test).

`POST /api/contexts` (`routes/contexts.ts`) assigns `((MAX(slide_index) + 1) % 8)`. The stored values are already reduced to 0–7, so once a user has 8 contexts `MAX` stays 7, and every later context gets 0. § 14 (`TASKS-DONE.md`) meant indexes to cycle 0–7, 0–7, … without reusing freed ones, and `ARCHITECTURE.md` § Context theming describes it as a monotonically increasing counter. The line moved in 170c7ba (§ 56) but the bug predates it.

Why the tests missed it: the wrap test in `test/routes/contexts.test.ts` checks only the 9th context, the first one past the boundary, which happens to be right.

User-visible effect: from the 10th context on, every new context gets the first slide tint.

- [ ] Write a failing real-DB test for the 10th and the 17th context first (expected 1 and 0)
- [ ] Choose a fix, e.g. an ever-increasing per-user counter with index = counter % 8, or a count of all the user's contexts, archived ones included (it reuses no index only as long as contexts are never hard-deleted; there's no delete endpoint today), and record the decision in `ARCHITECTURE.md` § Context theming (its formula is wrong today). Check it against § 42 (archiving, `TASKS-FEATURES.md`), whose open item assumes the never-reused counter, and against the `slideIndex` standing condition there (drop it if it keeps causing trouble)
- [ ] Fix `routes/contexts.ts`. Two creates at the same moment must not get the same index: today both read the same `MAX` under READ COMMITTED with no lock, so take the next value atomically (e.g. `UPDATE ... RETURNING` on a counter, or `SELECT ... FOR UPDATE`)
- [ ] If the fix adds a counter: a migration that sets it for existing users from their context count (stored indexes are already reduced mod 8, so `MAX` can't give it), and a decision on whether contexts that already got a wrong index (0 from the 10th on) are repaired or left
- [ ] Update the tests that seed `slideIndex` directly through `seedContext` (the 8-context wrap test and the no-reuse test), so they set up state the fix reads
- [ ] `npm test -w @priori/api` passes

### 10.12 The tasks list never shows a task's context or an inherited due date

Found while fixing § 10.8, by reading the code (not yet reproduced in a test).

`GET /api/tasks` returns each task's `contextId` (`queryTasks` in `db/queries.ts` selects the raw rows) and no `contexts` field, but the web `Task` type (`types/task.ts`) declares `contexts: string[]`. At runtime `contexts` is `undefined`, so `resolveTask` falls back to `[]` and `TaskCard` shows no context in the tasks list, neither a task's own nor an inherited one. The ranking page does show them, since `POST /api/rank` returns the engine's context names. The same goes for due dates: `resolveTask` has no `dueDate` at all, so a subtask with no due date of its own shows its parent's on the ranking page and none in the tasks list.

- [ ] Write a failing test for the tasks list showing a task's own context and a subtask's inherited context and due date
- [ ] Decide where the name comes from: the API returns `contexts` names (as `/api/rank` does), or the web resolves `contextId` against the contexts store. Make `types/task.ts` match what `GET /api/tasks` actually sends, and update `openapi.yaml` if the response changes
- [ ] Coordinate with § 55 (`TASKS-FEATURES.md`), whose web item has `resolveTask.ts` resolve context and due date from ancestors

### 10.13 Priority-1 tasks can be saved without a due date, then never ranked

Found while fixing § 10.9, by reading the code (not yet reproduced in a test).

The engine requires a due date for priority 1 (`normalizer.ts`: "priority=1 requires dueDate") and drops a task without one from ranking as `invalid`. Nothing stops such a task being saved, and the user isn't told it's excluded:

- `POST /api/tasks` (`routes/tasks.ts`) validates only the title; any priority is stored with or without `dueDate`.
- The task form: choosing priority 1 in `PriorityPicker` shows a date input displaying tomorrow (`value={dueDate ?? getTomorrow()}`), but `TaskCreationForm`'s `dueDate` state stays `undefined` until the user changes the date. Accepting the date shown saves the task with `dueDate: null`.

User-visible effect: a priority-1 task created with the date shown never appears in the ranking.

Since § 10.8, a priority-1 subtask without its own due date is valid when an ancestor has one (`documentation/ARCHITECTURE.md` § Deadlines in projects), so the check must accept an inherited date.

- [ ] Write failing tests first: a real-DB test that `POST /api/tasks` rejects priority 1 with no due date of its own or an ancestor's, and accepts it when the parent has one; and a form test that accepting the date shown submits that date
- [ ] Fix the form so the date shown is the date submitted (e.g. set `dueDate` to tomorrow when priority 1 is chosen)
- [ ] Validate in `POST /api/tasks`: 400 with a machine-readable `code` for priority 1 without an own or inherited due date (and priority 10 without recurrence, if recurrence is stored by then, § 51). Update `openapi.yaml`
- [ ] Decide what happens to existing priority-1 tasks with no due date (in the dev database, or none if there are none) and record it here
