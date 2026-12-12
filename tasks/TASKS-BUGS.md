# Bugs

Known bugs. When choosing what to work on, read this file first: open bugs come before everything in `TASKS-AI-PROCESS.md`, `TASKS-TECH.md` and `TASKS-FEATURES.md` (see `CLAUDE.md` § Task Tracking). This file always exists, even with no open bugs, because it's where new bugs are filed. Each fixed bug moves to its own file in `done/` (`10.N-bug-<slug>.md`).

---

## 10. Known Bugs (`known-bugs`)

Per-user decision: this section (and this file) stays even when its list is empty, rather than being archived away like other fully-completed sections — it's the standing place new bugs get filed. An individual bug still moves to its own file in `done/` once fixed; only the section title itself is exempt from archiving. See the note at the top of this file: known bugs come first.

Resolved bugs are in `done/` from § 10.8 on (`10.N-bug-<slug>.md`), and earlier ones in `TASKS-DONE.md` § 10.

### 10.10 `npm audit` reported 34 vulnerabilities, 5 critical

Found while aligning Node in PR #25 (§ 69); the same 34 were on `main`. After the patch and minor upgrades and the `drizzle-orm` upgrade below, 11 remain: 3 critical and 4 moderate fixed by the `vitest` upgrade still open, and 4 moderate in `drizzle-kit` accepted below. § 74's policy handles security updates like bugs, without a cooldown. The original 34: critical `vitest`, `@vitest/coverage-v8`, `storybook` and their dependencies `tinypool` and `cross-spawn`. High (10), including `drizzle-orm` (fix in 0.45.4), `react-router-dom`, `vite` and the indirect `zod`. Most are development tools; the runtime dependencies among them are `drizzle-orm` (API) and `react-router-dom` (web).

- [x] For each critical and high finding, check whether the vulnerable code path is reachable here (a dev-only tool, the API, or the shipped web app), and record it (checked 2026-12-12; none is reachable in the shipped web app or the API as used; the real exposures were the Storybook and Vite dev servers while running):

  | Finding | Pulled in by | Reachable? |
  |---|---|---|
  | `drizzle-orm` <0.45.2 (high): SQL injection through improperly escaped identifiers | API runtime | No: the API builds no identifiers from input (no `sql.identifier` or `sql.raw`; only static column references and one static `sql` CASE in `routes/tasks.ts`) |
  | `react-router` / `react-router-dom` <7.18.5 (high, 7 advisories) | Web runtime | No for the CSRF, SSR, RSC, turbo-stream, meta-refresh and `redirect()` advisories: the app is a client-side `BrowserRouter` app with no data router, SSR or `redirect()`. The `matchPath` ReDoS only runs in the user's own browser on their own URL |
  | `storybook` 10.0–10.6.1 (critical): code injection into the dev server from a malicious site or the local network | Dev only (`storybook dev`) | Yes, on the developer's machine while Storybook runs. The GitHub Pages build is static and unaffected |
  | `vite` 7.0–7.3.6 (high): `server.fs` bypasses, cross-origin script via custom middleware, `launch-editor` | Dev server, vitest | Partly, while `npm run dev` runs (localhost only); the `launch-editor` and `fs.deny` items are Windows-only |
  | `vitest` ≤4.1.10, `@vitest/coverage-v8`, `tinypool` (critical) | Tests only | No: the UI-server bug needs `--ui` (never used), the path traversal needs `vi.mock` redirects (no `vi.mock` in the repo), the `tinypool` RCE needs attacker-controlled worker options |
  | `cross-spawn` <7.1.0 (critical) | eslint, glob (dev) | No: Windows-only; development is on macOS, CI on Ubuntu |
  | `brace-expansion`, `browserslist`, `fast-uri`, `source-map-js`, `ws`, `zod` (high) | eslint, babel, stylelint, storybook, jsdom (dev) | No: denial of service or parsing bugs on our own config and source files |
- [ ] Upgrade under § 74's policy: patch and minor fixes together in one PR, each major (if `npm audit` offers only a major) in its own PR
  - [x] Patch and minor: `npm audit fix` moves `storybook` to 10.6.10, `vite` to 7.3.8, `react-router-dom` to 7.18.7 (their `package.json` floors raised to the fixed versions, `^7.3.7` and `^7.18.5`) and fixes every indirect critical and high finding except `tinypool`: 34 findings → 12 (3 critical, 1 high, 8 moderate). The other `@storybook/*` packages and `eslint-plugin-storybook` moved to 10.6.10 with it, since Storybook packages must share one version
  - [x] `drizzle-orm` 0.43 → 0.45.4 in its own PR (npm counts a 0.x minor as a major), with `drizzle-kit`'s `package.json` floor raised to the 0.31.11 already installed: 12 findings → 11 (3 critical, 8 moderate). The breaking change in between, 0.44's `DrizzleQueryError` wrapping driver errors, affects nothing here: the API reads no driver error codes, and its own `NOT_FOUND` thrown inside the split transaction still reaches the 404 handler. `drizzle-kit`'s moderates (`esbuild` 0.18 through `@esbuild-kit/*`) are accepted: no stable `drizzle-kit` fixes them (npm offers only a downgrade to 0.18 or the 1.0 release candidate), and the advisory is about `esbuild`'s `serve` dev server, which `drizzle-kit` never starts; it only uses `esbuild` to load TypeScript files (`drizzle.config.ts` and the schema in `src/db/schema.ts`)
  - [ ] `vitest` and `@vitest/coverage-v8` 3 → 4.1.11 or later in their own PR (no fixed 3.x exists); this also fixes `tinypool`, `@vitest/mocker` and the `glob` / `minimatch` / `test-exclude` moderates. The move to 5 is § 74's catch-up, one major per PR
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

### 10.14 `POST /api/rank` accepts a non-numeric available time or limit

Found by `/code-review` while fixing § 10.9, by reading the code (not yet reproduced in a test).

`routes/rank.ts` builds the engine parameters with `Number(body.availableTime ?? 30)` and `Number(body.limit ?? 3)`, with no check. A value like `"abc"` becomes `NaN`. Since § 10.9, a `NaN` available time puts every task in the `longer` duration group (both `===` and `<` are false against `NaN`), so the response is 200 with every result marked `durationMatch: "longer"`. Before § 10.9, every task got −2 instead. Other body fields (`energyLevel`, `location`, `context`) are cast without checks too.

- [ ] Write a failing real-DB test in `test/routes/rank.test.ts`: a non-numeric or non-positive `availableTime` returns 400
- [ ] Validate the rank body with the helpers in `apps/api/src/lib/validation.ts` (adding one for a positive finite number), returning 400 with a machine-readable `code`; decide which other fields are checked in the same pass. Update `openapi.yaml`
