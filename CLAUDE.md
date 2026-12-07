# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Naming

The app's name is **unsettled** — "Tendril" turned out to already be in use by another app/company and is being replaced. Until a new name is chosen, use **TempAppName** as a placeholder everywhere the app's name would otherwise appear — UI copy, docs, commit messages, general discussion. Don't reintroduce "Tendril" as the product name in new work. See `tasks/TASKS-FEATURES.md` § 41 for the task tracking the eventual real-name rollout (including internal identifiers like the `--tendril-*` token prefix, deliberately left alone for now — see that task for why).

The backend ranking engine (`packages/engine`) is called **Priori Engine** — this name is unaffected and correct to use when specifically discussing the Priori Engine's ranking system itself.

## Names in code

Every name says what it means to someone who reads only the place it's used, without opening its definition. Unclear names have been a recurring review finding, so check each name you add or change before showing the work.

- A function or constant is named for what it does or is for: `recordContextMerge(queryClient, fromId, toId)`, not `mergesFor(queryClient)` (which reads as "merge the QueryClient"); `STABLE_EMPTY_CONTEXTS_WHILE_LOADING`, not `NO_CONTEXTS`.
- A result or status names what happened, from the caller's side: `{ status: "not_created", reason: "list_not_loaded" }`, not `"not_ready"` (which doesn't say whether the call succeeded, failed or is still pending).
- A boolean names the condition it checks (`isLoaded`: the list is in the cache), not a nearby state that only sometimes matches it.
- A word that fits anything (`data`, `info`, `handle`, `process`, `ready`, `state`) needs a qualifier that says which one.
- An entity has one name in every layer: DB tables and columns, API routes and types, web types and components. `task` in the API isn't `item` in the UI. Text users see can differ from the code name. Renaming an entity is one coordinated pass across all layers, not a gradual drift.
- Prefer a clear name to a comment explaining an unclear one. When a name, a type or an extracted function can say what a comment says, change the code and drop the comment: fewer comments because the code says it is an improvement. Comments are for what code can't say, such as why a choice was made.

## Tests don't drive production code

Production code defines correct behaviour; tests verify it. Don't change production code only to make a test pass (weakening behaviour, adding dummy exports, matching an incorrect expectation). When a test fails, fix the test, fixture or setup to match the intended behaviour. If it can't pass without a product change, stop and explain the conflict, citing the files and code involved. Behaviour changes and refactors follow product requirements, and tests are updated after them.

## Approval Policy

The execution approval policy and the component implementation policy live in `AGENTS.md` (shared with other AI tools) and are imported here so every session loads them:

@AGENTS.md

Why: see `documentation/PROCESS.md` § Approval and pacing.

## Task Tracking

Active and upcoming work is tracked in four files in `tasks/`, and completed work is archived in `tasks/done/` and `tasks/TASKS-DONE.md`:

- `tasks/TASKS-BUGS.md` — known bugs, all in `## 10. Known Bugs`, one `### 10.N` subsection per bug.
- `tasks/TASKS-AI-PROCESS.md` — AI process: how the agent and the user work in this repo. Agent rule files (`AGENTS.md` and the `CLAUDE.md` files), hooks, skills, PR checks, doc and task templates, and the structure of the task files themselves. Product infrastructure (deployment, analytics, app tooling) stays in `tasks/TASKS-TECH.md`.
- `tasks/TASKS-TECH.md` — technical tasks: the goal is not a change users can see (refactors, infrastructure, tooling, docs, quality), and it isn't AI process.
- `tasks/TASKS-FEATURES.md` — features: the goal is a behaviour users see. A large feature keeps its technical subtasks, unless a technical part blocks other work or is needed by more than one feature; then it becomes its own `tasks/TASKS-TECH.md` section, linked from the feature with "Depends on §N".
- `tasks/done/` — the archive: one file per completed section or fixed bug, named `<N>-<category>-<slug>.md`, where the category is `bug`, `ai-process`, `tech` or `feature` (e.g. `69-ai-process-pr-checks-ci.md`, `10.8-bug-subtask-inheritance-in-rank.md`).
- `tasks/TASKS-DONE.md` — sections and fixed bugs (§ 10) archived before `tasks/done/` existed. § 71 moves its contents into `tasks/done/`.

Dependencies between the files are fine in any direction (a feature blocked by a bug, a technical task blocked by a feature).

**Read order.** When choosing what to work on, read `tasks/TASKS-BUGS.md` first. Read `tasks/TASKS-AI-PROCESS.md` only when `tasks/TASKS-BUGS.md` has no open, unblocked items, `tasks/TASKS-TECH.md` only when `tasks/TASKS-AI-PROCESS.md` has none either, and `tasks/TASKS-FEATURES.md` only when `tasks/TASKS-TECH.md` has none either, or when the user asks. When an item is blocked by a section in a file you haven't read ("Depends on §N", "Blocked by §N"), read just that section. A section's priority ("high priority", a file's priority-order line) ranks it within its own file; it doesn't change the order the files are read in. Before starting a feature section, check `tasks/TASKS-BUGS.md` and `tasks/TASKS-TECH.md` for open items in the same area and do those first, or ask the user.

**Section numbers** are shared across all the task files, `tasks/done/` included, and never renumbered or reused. A new top-level section takes the highest number across them + 1:

```bash
awk -F'[ .]' '/^## [0-9]+\./ && $2+0>m {m=$2+0} END {print m+1}' tasks/TASKS-*.md tasks/done/*.md
```

A new bug is a `### 10.N` subsection, numbered after the highest `10.N` in `tasks/TASKS-BUGS.md`, `tasks/TASKS-DONE.md` and `tasks/done/`.

**Archiving.** When every item in a top-level numbered section (`## N. ...`) is checked off with no open sub-items left anywhere in it, move that section's full content, unchanged, into a new file `tasks/done/<N>-<category>-<slug>.md` (its number, its category, and the slug from its heading), with a `Type: ai-process`, `Type: tech` or `Type: feature` line directly under its heading. The file name's category matches the `Type:` line. Leave no stub behind: a number missing from the active files is in `tasks/done/` or `tasks/TASKS-DONE.md`. Do not archive a section that has any unchecked item anywhere in it, even if most of it is done — a partially-complete section stays in full, including its already-completed subsections.

**Every PR leaves the repo consistent, or the gap tracked.** In the same PR as the change, update the task files so they describe the repository as it will be once the PR merges: tick finished items, reword items the change made out of date, and add new work it uncovered. A PR may leave an inconsistency (a doc describing something not yet built, two docs that disagree, code that doesn't follow a rule yet) only when an item in `tasks/TASKS-*.md` records closing it; add that item in the same PR if none exists.

**Exception: Known Bugs.** `tasks/TASKS-BUGS.md` and its `## 10. Known Bugs` header always exist, even with no open bugs — it's the standing place new bugs get filed. Each fixed bug is archived on its own: its full `### 10.N` subsection, unchanged, moves into a new file `tasks/done/10.N-bug-<slug>.md`, with a `Type: bug` line directly under its heading.

**Design docs: HLD, then LLD, then implementation.** Design docs live in `documentation/techDesign/<topic>/`, as `hld.md` (high-level design: decisions, flow, and which components, endpoints and tables are reused, extended or added) and `lld.md` (low-level design: implementation details such as API signatures, data objects, DB table structures and UI components). A new design doc gets a section in `tasks/TASKS-AI-PROCESS.md`, `tasks/TASKS-TECH.md` or `tasks/TASKS-FEATURES.md` in the same change; the section links to the doc, and the doc names its section (file and number) near the top, so each can be found from the other. When a task attached to an HLD is started, the first step is to write its LLD and get it approved. Implementation starts only after that approval.

**Pushing without a task-file change.** A `git push` hook (`.claude/hooks/check-tasks.sh`) blocks pushes whose outgoing commits don't touch `tasks/TASKS-BUGS.md`, `tasks/TASKS-AI-PROCESS.md`, `tasks/TASKS-TECH.md` or `tasks/TASKS-FEATURES.md`. When a change genuinely has nothing to track, add a line `Tasks: none — <reason>` to one of the commit messages.

Why: see `documentation/PROCESS.md` § Task tracking, § Hooks and § Documentation.

## Branch Workflow

Work happens on a short-lived branch off `main` (the default branch; there is no `master`), named `<type>/<short-description>`, e.g. `chore/repo-cleanup`, `feat/params-bar`, `fix/duplicate-context-option`.

Every change lands on `main` through a GitHub PR, even as a solo contributor — the PR is the reviewable record of plan → implementation → review. Never push directly to `main`.

**Starting**
- Branch from an up-to-date `main`: `git fetch origin`, then confirm local `main` matches `origin/main` before `git checkout -b`.

**Finishing** (only with explicit user approval at each outward-facing step: commit, push, PR creation)
1. Update the task files (`tasks/TASKS-BUGS.md`, `tasks/TASKS-AI-PROCESS.md`, `tasks/TASKS-TECH.md`, `tasks/TASKS-FEATURES.md`, and `tasks/done/` or `tasks/TASKS-DONE.md` when archiving) for the completed work as a commit on the branch (see § Task Tracking).
2. Run `/code-review` on the branch. Fix its findings, or raise the ones you disagree with with the user, before pushing. It checks the code against the CLAUDE.md rules, including the layer rules in `apps/web/CLAUDE.md` § Layers that lint can't check.
3. `git fetch origin`, then check divergence in **both** directions before pushing: `git log HEAD..origin/main` (remote commits the branch lacks) and `git log origin/main..HEAD` (exactly the commits the PR will carry — flag anything unexpected).
4. Push the branch: `git push -u origin <branch>`.
5. Open the PR with `gh pr create`, filling every section of `.github/pull_request_template.md`. In "How AI was used", list only interactions that changed the PR, one short line each: the user's corrections separately from slips the agent caught itself. Questions the user asked to understand the code aren't recorded, and prompts aren't quoted.
6. The user reviews and merges on GitHub. The agent never merges.
7. Afterwards: `git checkout main`, `git pull --ff-only`, then delete the branch locally and on the remote. End on a clean `main` in sync with `origin/main`.

To finalize a PR, use /finish-pr.

Why: see `documentation/PROCESS.md` § Branch and PR workflow.

## Architecture Documentation

Architectural decisions must be recorded in `documentation/ARCHITECTURE.md`. Update this file in the same commit as the decision — not after the fact. Each entry should capture: what was decided, why (the forces that drove it), and what alternatives were rejected. If a prior decision is superseded, mark it as such rather than deleting it. Process decisions don't go here; see § Process Decisions.

Why: see `documentation/PROCESS.md` § Documentation.

## Process Decisions

Before changing or proposing a change to a process rule (approval, task tracking, branch workflow, hooks, documentation rules), read its entry in `documentation/PROCESS.md`. Record the new decision there in the same commit as the rule change: what was decided, why, and the alternatives rejected. The rule itself stays in this file (or `AGENTS.md`), since this file is loaded into every session and `PROCESS.md` isn't.

## Technology and Architecture Choices

Prefer the minimal solution that satisfies current requirements and can be incrementally enhanced to support the planned features in this project. Avoid introducing abstractions, dependencies, or infrastructure that aren't needed yet.

When evaluating a technology or architecture decision:
- Choose the option with the smallest footprint that doesn't foreclose future needs
- Avoid choices that create tech debt (e.g. patterns that will need to be undone, not just extended, as the project grows)
- If there is genuine uncertainty about whether a simpler choice will hold up against future requirements, raise it explicitly before proceeding — describe the trade-off, identify the specific future features that create the tension, and ask the developer to weigh in before committing to an approach

## Commands

All commands are run from the repository root unless noted. The root `build`, `typecheck`, `test` and `test:coverage` scripts cover `packages/engine` only; web and API have their own workspace scripts, listed after the engine block.

CI (`.github/workflows/pr-checks.yml`) runs every package's typecheck and tests, and web lint and build, on each PR to `main`. Node is 26: `.nvmrc` sets it for CI, and `engines` with `engine-strict` in `.npmrc` makes npm refuse any other major.

```bash
npm ci                             # install all workspace dependencies (use this, not npm install)
npm install <pkg> [-w <workspace>] # add a new package — updates both package.json and package-lock.json; use npm ci for everything else

npm run build                      # compile packages/engine → dist/ (engine only)
npm run typecheck                  # type-check packages/engine without emitting (engine only)

npm test                           # run all engine tests (vitest run) — engine only, not web or API
npm run test:coverage              # run engine tests with v8 coverage report

# Run a single test file
npx vitest run packages/engine/test/ranker.test.ts

# Run the ranking CLI (defaults to test/data/tasks.example.json)
npm run rank -- --context garden --available-time 20 --energy medium --explain

# CLI flags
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


```bash
npm run dev                        # start API and web dev servers together (or dev:api / dev:web)

# Web (apps/web)
npm test -w @priori/web            # vitest run
npm run test:coverage -w @priori/web
npm run lint -w @priori/web        # eslint (zero warnings) + stylelint (src/**/*.module.css); must pass, see apps/web/CLAUDE.md
npm run lint:css -w @priori/web    # stylelint only
npm run build -w @priori/web       # tsc -b (type-check) + vite build — web has no separate typecheck script

# API (apps/api)
npm test -w @priori/api            # vitest run — real-DB tests need PostgreSQL at TEST_DATABASE_URL
                                   # (default postgresql://localhost/priori_test); migrations run automatically
npm run db:migrate -w @priori/api  # apply migrations to DATABASE_URL (default postgresql://localhost/priori_dev)
npm run db:seed -w @priori/api     # seed the dev database
npm run typecheck -w @priori/api   # tsc --noEmit over src/ and test/ (the API is never compiled)
```

`apps/api` has no lint script.

## Architecture

### Monorepo layout

```
packages/engine/   — Priori Engine: ranking library + CLI, with its tests
apps/api/          — HTTP API server (Node http + Drizzle/PostgreSQL); calls the engine
apps/web/          — web UI (React + Vite, Storybook)
documentation/     — design and product docs
```

### Area-specific guidance

Claude Code loads these automatically when working in the folder:

- `apps/web/CLAUDE.md` — frontend layout, Storybook rules, design tokens
- `apps/api/CLAUDE.md` — API server structure, DB access pattern, API testing strategy, API documentation
- `packages/engine/CLAUDE.md` — engine pipeline, key types, engine testing
