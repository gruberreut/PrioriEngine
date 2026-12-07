# Bugs

Known bugs. When choosing what to work on, read this file first: open bugs come before everything in `TASKS-AI-PROCESS.md`, `TASKS-TECH.md` and `TASKS-FEATURES.md` (see `CLAUDE.md` § Task Tracking). This file always exists, even with no open bugs, because it's where new bugs are filed. Fixed bugs move to `TASKS-DONE.md` § 10.

---

## 10. Known Bugs (`known-bugs`)

Per-user decision: this section (and this file) stays even when its list is empty, rather than being archived away like other fully-completed sections — it's the standing place new bugs get filed. An individual bug still moves to `TASKS-DONE.md` once fixed; only the section title itself is exempt from archiving. See the note at the top of this file: known bugs come first.

Resolved bugs are in `TASKS-DONE.md` § 10 (most recently § 10.7, the failing web lint).

### 10.8 Stored subtasks don't inherit context or due date when ranked

Found while designing AI task input (`documentation/techDesign/ai-task-input/hld.md`), by reading the code (not yet reproduced in a test). Filed as a bug at the user's request rather than waiting for § 53.

The engine's `inheritedValue` (`normalizer.ts`) walks up to the parent only when a field is `undefined`; any other value, including `null` and `[]`, counts as set. `routes/rank.ts` builds the engine input from DB rows with `dueDate: t.dueDate?.toISOString() ?? null` and `contexts: t.contextId ? [...] : []`, so a subtask with no due date or context of its own never inherits its parent's.

User-visible effect: a subtask under a project that has a context (e.g. *Garden*) but no context itself is excluded when ranking for that context (`context_mismatch`), and a subtask under a project with a due date is ranked as if it had none.

- [ ] Write a failing real-DB test in `test/routes/rank.test.ts`: a parent with a context and due date, a child with neither; ranking for that context includes the child, and the child's normalized due date is the parent's
- [ ] Fix the mapping in `routes/rank.ts`: a DB `null` becomes an omitted field (`undefined`), and no context becomes no `contexts` key, so the engine inherits
- [ ] Check the other fields in that mapping for the same problem (`lastSuggestedAt` should stay `null`, since it's per task and not inherited)
- [ ] Check the web side: `resolveTask.ts` already inherits `contexts`, so confirm the tasks list and ranking now agree

### 10.9 Ranking returns tasks longer than the available time

Moved from the Open Issues list in `TASKS-FEATURES.md` at the user's request. Found by reading the code, not yet reproduced in a test.

When ranking with an available time (e.g. 10 minutes), tasks whose duration exceeds it are still returned. `ranker.ts` only scores the fit (`durationBase` is `2` within budget, `-2` over it); nothing excludes an over-budget task, so it can still rank in the top results when its other scores are high.

- [ ] Write a failing test in `packages/engine/test/ranker.test.ts`: a task longer than `availableTime` with otherwise high scores isn't returned
- [ ] Decide whether over-budget tasks are excluded outright (a new exclusion reason, shown by `--explain` like the existing ones) or kept but always ranked below every task that fits, and fix accordingly
- [ ] Record the decision in `documentation/ARCHITECTURE.md` (Engine Pipeline)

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
