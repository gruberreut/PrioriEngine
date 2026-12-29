# packages/engine — AGENTS.md

Guidance for the Priori Engine (`packages/engine`). Cross-cutting rules (naming, approval policy, task tracking, branch workflow, decision records) live in the root `AGENTS.md`.

Before changing a design here, run `node scripts/decisions/decision-index.mjs --area engine` and read the records that apply. The architecture is in `packages/engine/ARCHITECTURE.md`.

## Engine pipeline (`packages/engine/src/`)

The engine processes a JSON task tree through four sequential stages:

1. **`taskLoader.ts`** — reads JSON from disk; accepts either a bare array or `{ tasks: [...] }`; flattens the nested tree into `LoadedTask[]`, preserving each node's `parent` reference and `depth`. The array-unwrapping and flattening helpers (`asTaskArray`, `flattenTaskTree`, `isLeafTask`) live in **`treeUtils.ts`** so they can be shared with the in-memory entry point below.

2. **`normalizer.ts`** — converts `LoadedTask[]` to `NormalizedTask[]`. Uses `inheritedValue` to walk up the parent chain for any missing field, so child tasks can omit fields that exist on the parent. Filters out non-leaf tasks (anything with children), completed tasks, and tasks that fail field validation. Returns `{ tasks, exclusions }`.

3. **`ranker.ts`** — scores and sorts candidates against `RuntimeParams`. Computes five score components (priority, urgency aging, energy fit, project flow bonus, recent suggestion penalty) weighted by `DEFAULT_WEIGHTS`. Duration isn't scored: each task's `durationMatch` (exact, shorter or longer than the available time) decides which tasks fill the results, exact first, then shorter, then longer; within the shorter and longer groups, the duration nearest the available time first, and tasks of the same duration by score. If any task has `status: "in_progress"`, ranking is blocked and that task is returned in `in_progress_block` mode instead. Context filtering (exact string match, case-insensitive) and then location filtering (tasks with `location: "anywhere"` always pass) happen before scoring. Tie-breaking is deterministic, among tasks of the same duration: total score → priority → priorityUpdatedAt → id.

4. **`output.ts`** — formats `RankResult` as plain text. In `--explain` mode, prints per-task score breakdowns and the full exclusion list.

**`runCli.ts`** wires the four stages together. **`api.ts`** (`rankFromPayload`) is the in-memory equivalent used by `apps/api`: it takes already-parsed JSON instead of a file path and runs flatten → normalize → rank, returning `RankResult` without formatting. **`index.ts`** is the package's public export surface. **`cliParse.ts`** extracts `RuntimeParams` and the task path from `process.argv`-style args. **`cli.ts`** is the thin entry point (excluded from coverage).

## Key types (`types.ts`)

- `RawTask` — raw JSON shape (all fields optional, supports `children`)
- `LoadedTask` — `RawTask` + `parent` + `depth` (post-flatten)
- `NormalizedTask` — fully resolved, validated task ready for ranking
- `RuntimeParams` — caller-supplied context for a single ranking run
- `RankResult` — either `recommendations` or `in_progress_block`

## Testing

Tests live in `packages/engine/test/`. JSON fixtures are in `test/fixtures/` (structured scenarios) and `test/data/tasks.example.json` (realistic sample). Coverage thresholds: 100% lines/functions/statements, 95% branches — enforced in CI by `npm run test:coverage` (plain `npm test` doesn't check them).

## Commands

Run from the repository root. The root `build`, `typecheck`, `test` and `test:coverage` scripts cover the engine only.

```bash
npm run build                      # compile packages/engine → dist/
npm run typecheck                  # type-check without emitting
npm test                           # all engine tests (vitest run)
npm run test:coverage              # with the v8 coverage report
npx vitest run packages/engine/test/ranker.test.ts   # one test file

# The ranking CLI (defaults to test/data/tasks.example.json)
npm run rank -- --context learning --available-time 20 --energy medium --explain

--tasks <path>                     # JSON task file (default: test/data/tasks.example.json)
--context <name>                   # filter by context label
--location home|in-person|anywhere # filter by location (tasks marked anywhere always pass)
--available-time <minutes>         # available time in minutes (default: 30)
--energy low|medium|high           # current energy level (default: medium)
--limit <n>                        # number of results (default: 3)
--explain                          # print per-task score breakdown + exclusions
--now <iso-date>                   # pin current time (for reproducible runs)
--last-completed-project <id>      # enable project flow bonus
```
