# Technical tasks

Technical work: the goal is not a change users can see (refactors, infrastructure, tooling, docs, quality), other than AI process (`TASKS-AI-PROCESS.md`). Read this file when `TASKS-BUGS.md` and `TASKS-AI-PROCESS.md` have no open, unblocked items, and before `TASKS-FEATURES.md` (see `CLAUDE.md` § Task Tracking).

**Priority order:** § 76 (verify the client data store in the running app) first, since what it finds is filed as bugs, then § 74 (dependency updates), then § 87 (a `Text` component), before more text styling piles up for it to replace, then §67 (`RankingPage` tests), since §30 rewrites that page, then §48 (shared queries split by entity), then the rest of this file in order. § 84 (`openapi.yaml` sync check) is low priority: it comes after § 76, § 30 and § 38 (deployment).

**§37 (Alpha Readiness)** collects everything needed to deploy an Alpha to friends and family for feedback, cross-referencing sections in all the task files, including §38 (Deployment) and §39 (Alpha access control). Check there for the current shape of that effort rather than re-deriving it from the full section list.

Section numbers are shared with `TASKS-BUGS.md`, `TASKS-AI-PROCESS.md`, `TASKS-FEATURES.md`, `TASKS-DONE.md` and the archive files in `done/`, and never reused. A number missing here is in one of those.

---

## 76. Verify the client data store in the running app (`verify-data-store-app`) — high priority

Filed out of order, before § 74, because it's high priority; found by an external review of the § 56 / § 69 work. PRs #22 and #23 (the client data store, § 56) both say they weren't tried in the running app, so the store has been checked only by tests. Run each check below by hand in `npm run dev`, write the result next to it, and file anything wrong as a bug in `TASKS-BUGS.md`.

- [ ] The ranking page loads, and the contexts appear on both the ranking page and the Add tasks page
- [ ] Add a context, then a task inside that new context: both appear everywhere they should
- [ ] A duplicate context name: typed in the form, and taken on the server only (created from another tab)
- [ ] Network offline in DevTools during a create: the create pauses (TanStack's default `networkMode: "online"`), shows no dialog, and is sent when the network comes back
- [ ] A request that fails during a create (block the request in DevTools, or stop the API): the failure dialog appears, and OK refreshes
- [ ] Create 10+ contexts: the tints keep cycling through all eight in creation order (§ 10.11), and the parameters page and "All" stay untinted, on the page background (§ 10.15)

Related: § 77 (Playwright) automates the first journeys.

---

## 74. Dependency updates (`dependency-updates`) — high priority

Dependencies fall behind until an upgrade is a large, risky jump across several major versions. This section sets a policy that keeps every gap small, and automates what can be automated. Depends on § 69: update PRs are only safe to merge when CI checks them.

The policy:
1. **Runtimes.** Node is the current Active LTS, in `.nvmrc`, the single source for CI and the user's machine; move to the next LTS within two months of its LTS promotion each October. Postgres adopts a new major once it has had its first minor release (about three months after GA), and the same major runs locally, in CI and in production (§ 38).
2. **Automated update PRs come from Dependabot**, for npm and GitHub Actions. It's built into GitHub, free, and needs no third-party app with repo access (the same reasoning as `actions/*` only, `documentation/PROCESS.md` § CI). Rejected: Renovate, which has more options but is a third-party app.
3. **Patch and minor updates** come as one grouped PR a week. When CI is green, the user reviews and merges it.
4. **Each major update gets its own PR**, never grouped and never mixed with feature work. The PR lists the changelog's breaking changes that affect this repo and what was changed for them. A large one gets an LLD-style plan first.
5. **Never more than one major behind**, so each major is handled while it's the only gap.
6. **Cooldown:** Dependabot waits before proposing a freshly published version (e.g. 7 days, 30 for majors), since most malicious npm releases are caught and pulled within days. Security updates skip the cooldown and are handled like bugs.

Who starts what: Dependabot opens the update PRs on its schedule. A green patch/minor group needs only the user's review. A failing group, a major or a security update needs the user to open a session for it. Runtimes have no automatic trigger, so the standing item below is theirs.

- [ ] Write the policy into `documentation/PROCESS.md` and a short rule into `CLAUDE.md`
- [ ] Add `.github/dependabot.yml` (npm and GitHub Actions, weekly, patch and minor grouped, majors separate, cooldowns), and turn on Dependabot security updates
- [ ] Catch up: run `npm outdated`, list the gaps of a major version or more, and upgrade them one PR at a time. (`@types/node` was already aligned with `.nvmrc` at `^26` in PR #25, and should stay on the `.nvmrc` major so typechecks check against the Node that runs the code)
- [x] Make the user's machine follow `.nvmrc`: an `engines` field with `engine-strict=true` in `.npmrc`, so `npm ci` on another Node major fails, plus switching the machine to Node 26 (`nvm use` or Homebrew). Done in PR #25: `engines` is `^26`, and the user's machine runs Node 26 from Homebrew's `node` formula (`node@26` is only an alias of it until Node 27 ships in April 2027; after that a `brew upgrade` moves `node` to 27, `engine-strict` refuses to install, and `brew install node@26` puts the machine back on 26)
- [ ] Upgrade Postgres to 18 on the user's machine (dump and restore the dev database), in the CI service container and in `CLAUDE.md`; take 19 under the policy
- [ ] **Runtime check (standing: never ticked, so this section isn't archived).** Next check due: 2027-02, when Postgres 19.1 is expected (minor releases come quarterly); then 2027-10, when Node 27 becomes LTS. When choosing work from this file, compare the due date with today and raise it with the user once it's reached; after the check, move the date to the next one

**Verified by:** Dependabot's first grouped PR passes CI, and `npm outdated` shows no package more than one major behind.

---

## 75. Web types and imports follow the layers (`web-types-layers`)

Found while adding `apps/web/CLAUDE.md` § Shared types in PR #23. Two gaps remain after it.

**Data shapes defined in UI components.** `services/rankingService.ts` imports the shapes of its requests and responses from ranking components, so `services/` depends on the UI:

| Type | Defined in | Imported by |
|---|---|---|
| `RankParams` | `features/ranking/ParamsForm/ParamsForm.tsx` | `services/rankingService.ts`, `RankingPage` |
| `ScoreBreakdownData` | `features/ranking/ScoreBreakdown/ScoreBreakdown.tsx` | `services/rankingService.ts`, `entity/TaskCard`, `ResultsPanel` |
| `RankResultMode` | `features/ranking/ResultsPanel/ResultsPanel.tsx` | `services/rankingService.ts`, `RankingPage`, `ResultsSlide` |

**Presentational components in `features/` aren't linted.** The rule that presentational components never import `data/` or `services/` is enforced only in `components/` and `entity/`. `TaskCreationForm` imported `ContextItem` from `services/` without lint noticing (fixed in PR #23).

Related: § 66 (`TaskCard` imports `features/`); moving `ScoreBreakdownData` to `src/types/` removes one of those imports.

- [ ] Move `RankParams`, `ScoreBreakdownData` (with its `DurationMatch`, added by § 10.9) and `RankResultMode` to `src/types/` (a ranking file, e.g. `types/ranking.ts`), and point every importer there
- [ ] Add a lint rule so `services/` can't import from `features/`, `entity/` or `components/`
- [ ] Extend the presentational rules (no `data/`, no `services/`) to files in `features/` whose names don't end in `Page` or `Container`
- [ ] Fix whatever the new rules turn up

**Verified by:** `npm run lint -w @priori/web` passes with the new rules, and a throwaway import of `services/` in a presentational `features/` component fails it.

---

## 77. End-to-end tests with Playwright (`e2e-playwright`)

Found by an external review of the § 56 / § 69 work: the web tests stub `fetch` and the API tests call handlers directly, so nothing checks that the web app and the API work together. § 76 checks that by hand once; this section makes it a check on every PR.

- [ ] Set up Playwright in `apps/web`, running against the real API and a test database (like the API tests' `TEST_DATABASE_URL`)
- [ ] First journeys: create a context and a task inside it, and see the task; the failure dialog when a create's request fails (abort it with `page.route(...).abort()`; going offline with `setOffline` only pauses the create, see § 76)
- [ ] Run it as its own job in the PR checks workflow (`.github/workflows/pr-checks.yml`), and add the job to the "main: PR checks required" ruleset
- [ ] Record the decision in `documentation/ARCHITECTURE.md`, with the alternatives considered
- [ ] Add the command to `CLAUDE.md` § Commands

**Verified by:** the job is green on its PR, and a throwaway change that breaks one journey turns it red.

---

## 79. One shared set of priority labels (`priority-labels`)

A small change. Found by an external review of the § 56 / § 69 work. `TaskCreationPage.tsx` defines its own `PRIORITY_LABELS` map (and a `CreatedTaskRow` component) in the page file, and `PriorityPicker`'s `OPTIONS` repeat the same five labels (Urgent, Soon, Medium, Later, Ongoing for 1, 3, 6, 8, 10).

- [ ] Move the labels to one shared place both import (labels are display terms, which `apps/web/CLAUDE.md` § Layers keeps out of `domain/`, so a UI utility in `features/tasks/` fits), and use it in `PriorityPicker` and `TaskCreationPage`
- [ ] Move `CreatedTaskRow` out of the page file into its own component with a story, or record why it stays (`AGENTS.md` § Component Implementation Policy: a page doesn't mix in presentational components)
- [ ] `npm run lint -w @priori/web` and `npm test -w @priori/web` pass

---

## 67. `RankingPage` tests (`ranking-page-tests`)

`RankingPage` has no tests, so its slide logic is checked only by hand. That includes the version check that drops stale rank responses, rebuilding the slides when the context list changes, and reloading the slide on screen after a rebuild (added at the § 56 PR review). § 30 rewrites much of this page, so these tests should exist first, to show what stays the same.

- [ ] Add `RankingPage.test.tsx` (jsdom, with a fresh `QueryClient` and `fetch` stubbed, like `data/contexts.test.tsx`). Cover: one slide per context after "All", in creation order, each tinted by its position; swiping to a slide loads it once; a params change makes in-flight responses stale and reloads the slide on screen; a change to the context list rebuilds the slides, drops in-flight responses and reloads the slide on screen; a failed rank shows the error state
- [ ] Do this before § 30 changes `RankingPage`

---

## 66. `TaskCard` imports from `features/` (`entity-imports-features`)

`src/entity/TaskCard/TaskCard.tsx` imports `ScoreBreakdown` and `LocationIcon` from `src/features/ranking/`. An entity component is shared across features, so it shouldn't depend on one feature's folder (`apps/web/CLAUDE.md` § Web frontend layout). Found while adding the layer lint rules in § 56; that's why the `entity/` rule doesn't block `features/` imports yet.

- [ ] Move `ScoreBreakdown` and `LocationIcon` (with their stories, tests and `location.ts`) to `src/entity/` or `src/components/`, whichever fits each, and update their story titles
- [ ] Add `features/` to the `entity/` block in `apps/web/eslint.config.js` § Layer rules (the `components/` block already has it)

---

## 48. Split shared queries by entity into `db/sharedQueries/` (`shared-queries-by-entity`) — high priority

Filed out of order, right after Known Bugs, because it's high priority; the section number doesn't reflect that.

`apps/api/src/db/queries.ts` holds the queries that more than one file needs, so they aren't duplicated when one entity's code reads another entity's data (e.g. `routes/rank.ts` reading tasks through `queryTasks`). With every entity in one file it will keep growing and mix entities together. Split it into one file per entity so each entity's shared access is easy to find and review.

Scope stays **shared queries only**: the directory's purpose is de-duplication across files. Queries used by just one route stay inline in that route, as today.

Current contents (31 lines): `queryTasks` and `groupTasksByParent`, both task-related, used by `routes/tasks.ts` and `routes/rank.ts`. `contexts` and `users` have no shared queries yet.

- [ ] Replace `apps/api/src/db/queries.ts` with a directory `apps/api/src/db/sharedQueries/`, one file per entity named after its table in `schema.ts` (`tasks.ts` now; `contexts.ts`, `users.ts` only when their first shared query exists, no empty placeholder files)
- [ ] Move the `Db` type into a shared `sharedQueries/types.ts`, so each entity file doesn't redefine it
- [ ] No re-exporting `index.ts`: callers import from the entity file directly (`../db/sharedQueries/tasks.js`), so the import shows which entity is being accessed
- [ ] Connect each entity's route file to its shared-queries file: import from it where the route uses a shared query; where it doesn't (yet), a short comment at the top of the route file pointing at `db/sharedQueries/<entity>.ts`, only once that file exists
- [ ] Move `test/db/queries.test.ts` to `test/db/sharedQueries/tasks.test.ts`, mirroring the new structure
- [ ] Update the Database Access Pattern section in `apps/api/CLAUDE.md`: new path, one file per entity, shared-only scope, import-or-comment link from the route file
- [ ] Record the decision in `documentation/ARCHITECTURE.md` in the same commit (why per-entity, why shared-only, why no barrel `index.ts`), and update its existing `queries.ts` mentions (the directory tree, the `hasChildren` note, the shared-query rule, the `groupTasksByParent` note)
- [ ] Update the `queries.ts` mention in `documentation/techDesign/user-provisioning/lld.md`
- [ ] `npm test -w @priori/api` passes

---

## 4. Components

One component at a time. Each must be reviewed in local Storybook before the next begins.
Reference: `documentation/TESTING_PAGE_COMPONENTS.md`, `guidelines/COMPONENT_BEST_PRACTICES.md`

**Setup (do once before first component):**
- [x] Install Storybook in `apps/web`: `@storybook/react-vite`
- [ ] Create `apps/web/test/storyFixtures.ts` with fixture data derived from `packages/engine/test/data/tasks.example.json`

---

### 4.1 `Select` ✓

Base dropdown primitive. Supports optional `placeholder` prop which renders a leading option and maps its selection to `undefined`.

- [x] Implement `Select` component with props: `options`, `value`, `onChange`, `label`, `placeholder`, `disabled`
- [x] Write stories: Default, WithPlaceholder
- [x] Review in Storybook — **approved**

---

### 4.1b `Checkbox` ✓ _(added)_

Base checkbox primitive with optional label. Lives in `src/components/` alongside `Select`.

- [x] Implement `Checkbox` with props: `checked`, `onChange`, `label` (optional), `disabled`
- [x] Write stories: Off, On, NoLabel, Disabled (interactive — stories use local state)
- [x] Review in Storybook — **approved**

---

### ~~4.2 `ContextSelect`~~ _(removed)_

Inlined into `ParamsForm`. Thin wrapper added no value as a standalone component.

---

### ~~4.3 `AvailableTimeSelect`~~ _(removed)_

Inlined into `ParamsForm`. Fixed options with no logic; not worth a separate file.

---

### ~~4.4 `EnergySelect`~~ _(removed)_

Inlined into `ParamsForm`. Same reasoning as `AvailableTimeSelect`.

---

### ~~4.5 `ExplainToggle`~~ _(replaced by `Checkbox`)_

Inlined into `ParamsForm` using the `Checkbox` base primitive.

---

### 4.6 `ParamsForm` ✓

Composes context, available time, and energy selects (inlined) plus `Checkbox` for explain. Emits `onSubmit` with typed `RankParams`.

- [x] Implement `ParamsForm`
- [x] Write stories: Default (idle), Loading, No contexts
- [x] Review in Storybook — **approved**

---

### 4.7 `ScoreBreakdown` ✓

Score detail panel rendered inside a task card when explain is on.

- [x] Implement `ScoreBreakdown`
- [x] Write stories: All positive, With penalties, Zero flow bonus
- [x] Review in Storybook — **approved**

---

### 4.8 `TaskCard` ✓

Single ranked task. Conditionally renders `ScoreBreakdown`.

- [x] Implement `TaskCard`
- [x] Write stories: Explain off, Explain on, Long title
- [x] Review in Storybook — **approved**

---

### 4.9 `InProgressBlock` ✓

Shown when the engine returns `in_progress_block` mode.

- [x] Implement `InProgressBlock`
- [x] Write story: Default (task title + action list)
- [x] Review in Storybook — **approved**

---

### 4.10 `EmptyState` ✓

Shown when ranking returns zero results.

- [x] Implement `EmptyState`
- [x] Write stories: With context, Without context
- [x] Review in Storybook — **approved**

---

### 4.11 `ResultsPanel` ✓

Composes `TaskCard`, `InProgressBlock`, and `EmptyState`. Switches between states based on `RankResult`.

- [x] Implement `ResultsPanel`
- [x] Write stories: No result, Three cards (explain off), Three cards (explain on), In-progress block, Empty state
- [x] Review in Storybook — **approved**

---

### 4.12 `Breadcrumbs` (`task-breadcrumbs`) ✓

Shows ancestor context for subtasks inside `TaskCard`. When a task is nested under a project or parent task, the title alone may not provide enough context — breadcrumbs display the ancestor chain above the title.

**Engine:**
- [x] `types.ts` — add optional `ancestors?: { id: string; title: string }[]` to `NormalizedTask`
- [x] `normalizer.ts` — populate `ancestors` by walking the `LoadedTask.parent` chain (root-first order); omit when the task has no parent

**Frontend:**
- [x] Add optional `ancestors?: { id: string; title: string }[]` to `Task` in `src/types/task.ts` and `src/entity/TaskCard/TaskCard.tsx`
- [x] Create `Breadcrumbs` component in `src/components/Breadcrumbs/` — renders `Ancestor1 › Ancestor2` in muted style; displayed above the title, full width
- [x] Write `Breadcrumbs` stories: TwoLevels, SingleParent, ThreeLevels
- [x] Review in Storybook — **approved**
- [x] Integrate `Breadcrumbs` into `TaskCard` — render above title when `task.ancestors` is present and non-empty
- [x] Update `TaskCard` stories: add WithAncestors, WithDeepAncestors variants
- [x] Review in Storybook — **approved**

**Integration:**
- [x] Update `rankingService.ts` — map `ancestors` from `NormalizedTask` to `TaskData` when present

_Note: `TaskCard` was moved from `src/features/ranking/` to `src/entity/` as part of this task, establishing the entity component layer._

---

## 16. OpenAPI documentation maintenance (`openapi-maintenance`) — low priority

Each item waits for its own trigger below; per `CLAUDE.md`'s "smallest footprint" guidance, don't do any of them preemptively. The gate and CORS items' trigger is now met by the planned deployment, and § 37 and § 38 track them.

The spec/route sync check and publishing the docs outside the running server moved to § 84, which the user decided to do without waiting for their triggers.

- [ ] **Gate or remove `/docs` and `/openapi.yaml`** — currently unauthenticated, which is fine while everything is localhost-only.
  **Trigger:** `apps/api` is deployed anywhere reachable outside localhost.
- [ ] **Revisit CORS** — `Access-Control-Allow-Origin` is hardcoded to `http://localhost:5173` in `lib/http.ts`.
  **Trigger:** same as above — any real deployment, or a second frontend origin.
- [ ] **Bump `swagger-ui-dist`** — pinned to `^5.32.14` in `apps/api/package.json`. Not tied to a project milestone; routine dependency maintenance whenever convenient.

---

## 24. New TempAppName primitives (`tendril-primitives`)

Scheduled by § 22.8 — `documentation/DESIGN-TOKENS-BY-COMPONENT.md` § 4 carries the token blocks and target values only; these subsections are what actually schedules building them. **These are specifications, not implementations** — nothing below has a component file, a story, or a call site yet.

**Depends on:** § 22.1 — satisfied (`--control-height-*`, `--radius-*`, `--focus-ring*`, `--motion-*` all landed in `tokens.css`).

**Build order:** `Button` (§ 24.1) first, held for review before any of the other nine start — it settles the Layer-3 conventions the rest repeat. § 24.4–24.10 (the seven table-only components) additionally expand their `documentation/DESIGN-TOKENS-BY-COMPONENT.md` § 4.4 row into a full token block as part of their own task, not up front.

**Fixed during § 24.1/24.2 work, cross-cutting:** the user supplied the real design file (`documentation/Tendril components design.png`, dark theme) and flagged that the app/Storybook background had been set to `--color-bg-surface` — the artboard shows the opposite pairing: `--color-bg-page` (canvas) is the page everything sits on, `--color-bg-surface` is for things that lift off it (cards, inputs, menus, chips). Fixed the root in both places (`apps/web/src/index.css`'s `:root`, `.storybook/preview.ts`'s body background) to `--color-bg-page`. That surfaced the same pre-existing mistake in nine component files that were using `--color-bg-page` for their *own* elevated fill instead of `--color-bg-surface` (previously invisible because the page itself was wrongly the surface color, which accidentally gave some contrast) — fixed all of them: `TaskCard.module.css` (`.outlined`, `.dense`), `Select.module.css`, `LocationPicker.module.css`, `EnergyPicker.module.css`, `TaskCreationForm.module.css` (title input, new-context input), `TaskCreationPage.module.css`, `TaskTreeItem.module.css`, `DurationPicker.module.css`, `PriorityPicker.module.css` (pill button, date input), `ThemeToggle.module.css`. These are all still pre-migration components referencing Layer 2 directly — no Layer-3 groups were added here, that happens when each one gets its own § 24.x task.

**Per-component checklist** (from `documentation/DESIGN-TOKENS-BY-COMPONENT.md` § 5 — apply to every subsection below rather than repeating it ten times):
```
- [ ] Layer-3 block added to tokens.css under a `/* <Component> — components/<Component> */` header
- [ ] Every entry defaults to a Layer-2 role; each literal has a comment saying why
- [ ] No new dark-mode override for a component token
- [ ] Module CSS references ONLY --<component>-* (layer3.test.ts, added in § 22.6, checks this automatically once the group comment lands)
- [ ] No literal hex, px radius, or px height left in the module CSS
- [ ] :focus-visible styled; browser default suppressed
- [ ] Anything tappable is ≥44px (or the group containing it is)
- [ ] Hover and active states present for interactive elements
- [ ] Transitions use --motion-fast/--motion-ease, not ad-hoc timings
- [ ] Verified in light and dark, at 360pt width
- [ ] Body text ≥4.5:1 on its own background in both modes
- [ ] Stories cover every visual state, including disabled and error
- [ ] Docs page gets a `<ComponentTokens prefix="--<component>-" />` block (component built in § 22.6) — also confirms layer3.test.ts's directory-match assertion passes
```

---

### 24.1 Button (`primitive-button`)

The most-needed missing primitive. Variants: `primary`, `secondary`, `ghost`, `destructive`. Sizes: `sm` 36, `md` 46, `icon` 44 square. Props: `variant`, `size`, `block`, `disabled`, `loading`.

```css
  /* Button — components/Button */
  --button-height:            var(--control-height-lg);
  --button-height-sm:         var(--control-height-sm);
  --button-radius:            var(--radius-md);
  --button-radius-sm:         var(--radius-sm);
  --button-pad-x:             var(--space-5);
  --button-pad-x-sm:          var(--space-3);
  --button-size:              var(--font-size-body);
  --button-weight:            500;

  --button-primary-bg:        var(--color-primary);
  --button-primary-bg-hover:  var(--color-primary-hover);
  --button-primary-bg-active: var(--color-primary-active);
  --button-primary-fg:        var(--color-text-on-primary);

  --button-secondary-border:  var(--color-border-input);
  --button-secondary-fg:      var(--color-text-body);
  --button-secondary-bg-hover: var(--color-primary-tint);

  --button-ghost-fg:          var(--color-primary);
  --button-ghost-bg-hover:    var(--color-primary-tint);

  --button-danger-border:     var(--color-error);
  --button-danger-fg:         var(--color-error);

  --button-bg-disabled:       var(--color-bg-disabled);
  --button-fg-disabled:       var(--color-text-disabled);

  --button-icon-size:         var(--control-height-md);
  --button-icon-radius:       var(--radius-md);
```

Primary is a **fill**, not an outline — this app is TempAppName throughout, the two systems (TempAppName fills, Nocturne outlines) are never mixed. Focus: `box-shadow: var(--focus-ring-offset)` on filled variants, `var(--focus-ring)` on outlined ones.

- [x] Build `components/Button` per the checklist above
- [x] Stories: all four variants × both sizes, plus `block`, `disabled`, `loading`, and the icon-only 44px square variant
- [x] Review in Storybook — **approved**
- [x] Integrate at existing call sites: `EmptyState.tsx`'s "← Back to parameters" button (now `ghost`/`sm`, wrapped in a centered `.backButtonWrapper` since Button doesn't take a `className`); `TaskCreationForm.tsx`'s Add/Cancel (inline context creation, `sm`), Cancel/Save task (form actions — Save now uses `Button`'s own `loading` spinner instead of swapping to "Saving…" text), removing the now-dead `.addButton`/`.cancelContextButton`/`.cancelButton`/`.submitButton` CSS
- [x] Extended `Button` with optional `type` (`"button" | "submit"`, default `"button"`) and made `onClick` optional — needed for `TaskCreationForm`'s submit button, which relies on the enclosing `<form onSubmit>` rather than a click handler
- [ ] **Decided (not integrated):** `TaskCard.tsx`'s complete/snooze/delete/start icon actions keep their existing bespoke markup/inline-color styling rather than moving to `Button` — the per-action pastel tints (`InProgressBlock.tsx`) don't fit the four fixed variants, and forcing them through `Button` now would mean picking colors without a real design pass. Revisit as its own task if/when TaskCard's action styling is redesigned.

---

### 24.2 TextInput / Textarea (`primitive-text-input`)

**Depends on:** § 24.1 (`Button`) reviewed and approved first.

The label/control/help triplet is one component with `label`, `help`, and `error` props — not three separate components. Error state changes the border and the help color; it does not change the background. Textarea shares the same token block; `--input-pad-y`/`--input-min-height` are textarea-only.

```css
  /* TextInput — components/TextInput */
  --input-height:          var(--control-height-xl);
  --input-radius:          var(--radius-md);
  --input-pad-x:           var(--space-4);
  --input-pad-y:           var(--space-3);      /* textarea only */
  --input-min-height:      92px;                /* textarea only — tall enough
                                                    for a few lines before the
                                                    field scrolls; not tied to
                                                    any existing role */
  --input-bg:              var(--color-bg-surface);
  --input-border:          var(--color-border-input);
  --input-border-focus:    var(--color-primary);
  --input-border-error:    var(--color-error);
  --input-fg:              var(--color-text-strong);
  --input-fg-placeholder:  var(--color-text-disabled);
  --input-bg-disabled:     var(--color-bg-disabled);
  --input-size:            var(--font-size-body);
  --input-label-size:      var(--font-size-micro);
  --input-label-fg:        var(--color-text-body);
  --input-help-size:       var(--font-size-micro);
  --input-help-fg:         var(--color-text-muted);
  --input-help-fg-error:   var(--color-error);
```

- [x] Build `components/TextInput` per the checklist above, sharing markup/tokens between the single-line and textarea variants — one internal `FieldChrome` renders the label/control/help triplet for both `TextInput` and `Textarea` via a render-prop, so the a11y wiring (`id`, `aria-describedby`, `aria-invalid`) isn't duplicated
- [x] Props: `label`, `help`, `error`, `hideLabel` (visually hides the label via the app's existing global `.sr-only`, needed for `TaskCreationForm`'s title field which has no visible label today), plus the standard controlled-input set (`value`, `onChange`, `placeholder`, `disabled`, `type` for TextInput vs. `rows` for Textarea) — no artboard was available to check exact naming against, so these are a best-effort match to the task's own stated set; open to renaming on review
- [x] Stories: default, focused (autofocus via a small ref-based wrapper, no interaction-test addon in use elsewhere in this repo), disabled, help, error (with `help` replaced by the error message), and the textarea variant at its `--input-min-height` floor
- [x] User supplied the real artboard (`documentation/Tendril text input design.png`) after the component was built from the § 4 spec snippet alone. Checked against it and fixed two real mismatches: `--input-label-size` was `--font-size-micro` (11px) but the artboard's field labels render bold and body-sized — `--font-size-micro` is correct for `--input-help-size` (the small gray annotation captions) instead, not the label; `--input-label-fg` was `--color-text-body` but the artboard's labels read as strong/dark ink, not muted. Also added `--input-fg-disabled` (`--color-text-disabled`) — the disabled example's value text is visibly faded, which nothing in the original spec snippet accounted for (only the background was specified as changing). Background, border, focus ring (3px tint ring + accent border), error styling, placeholder color, and textarea's 12px padding all matched the artboard as originally built.
- [x] Review in Storybook — **approved**
- [x] Integrate at existing call sites: `TaskCreationForm.tsx`'s task-title input (its `titleError` boolean now maps to `error="Title is required"`) and its inline "new context name" input (kept its Enter/Escape `onKeyDown` and `autoFocus`); `PriorityPicker.tsx`'s `<input type="date">`. Removing the raw markup left `.titleInput`/`.inputError`/`.errorText`/`.newContextInput` (TaskCreationForm) and `.dateInput` (PriorityPicker) dead — deleted.
- [x] Extended `TextInput` with `autoFocus` and `onKeyDown` (both pass straight through to the underlying `<input>`) — needed by the two `TaskCreationForm` call sites (autofocus on mount; Enter submits the new context, Escape cancels it), neither anticipated when the component was built in isolation

---

### 24.3 Card (`primitive-card`)

**Depends on:** § 24.1 (`Button`) reviewed and approved first.

```css
  /* Card — components/Card */
  --card-bg:             var(--color-bg-surface);
  --card-radius:         var(--radius-lg);
  --card-pad:            var(--space-5);
  --card-border:         var(--color-border);
  --card-border-active:  var(--color-primary);
  --card-shadow:         var(--shadow-sm);
  --card-shadow-active:  none;            /* the active card is marked by its
                                             border, not by lifting off the page */
  --card-title-size:     var(--font-size-label);  /* 16px — reuses the existing
                                                      role instead of repeating
                                                      its value as a literal */
  --card-title-fg:       var(--color-text-strong);
  --card-meta-size:      var(--font-size-meta);
  --card-meta-fg:        var(--color-text-muted);
  --card-kicker-size:    9.5px;   /* smaller than every existing --font-size-*
                                     role; the kicker sits above the title as
                                     a label on a label, and nothing else in
                                     the set needs this size */
  --card-kicker-fg:      var(--color-primary);
```

Note: this is a distinct primitive from the existing `entity/TaskCard`, which predates this token model and (as of the cross-cutting background-token fix earlier in § 24) now uses `--color-bg-surface`/`--color-border` directly rather than going through `--card-*`. Whether `TaskCard` should eventually be rebuilt on top of this `Card` primitive, or stay separate, is an open question for whenever this task starts — not decided here.

- [x] Build `components/Card` per the checklist above. Props landed as `title`, `kicker?`, `meta?`, `active?`, and a `children` content slot (for e.g. action buttons) — derived from the dark-theme artboard's "NEXT / Ring the bike shop about the wheel / Ten minutes… / [Done] [Later]" example (`documentation/Tendril components design.png`, CARD · LIST ROW section), no separate artboard 05 was available. Card itself is presentational only (no `onClick`/focus handling) — the artboard's own interactive elements inside a card are separate `Button`s
- [x] Stories: default (no kicker), with kicker, active (with `Done`/`Later` `Button` children, bordered, no shadow)
- [x] Review in Storybook — **approved**
- [x] Made `title` optional (children render as the entire content when omitted) — neither flagged call site has title/meta text of its own: `InProgressBlock` wraps a nested `TaskCard` + a prompt string, and `ResultsSlide`'s skeleton renders shimmer placeholder bars, not real text. Added a `ChromeOnly` story demonstrating this mode.
- [x] Integrate at existing call sites: `InProgressBlock.tsx`'s bordered/padded container (deleted `.container` CSS) and `ResultsSlide.tsx`'s `.skeletonCard` (deleted its CSS) both now use `Card` in chrome-only mode, both at `Card`'s single default radius (`--radius-lg`) — briefly added a second `radius="compact"` variant to match the skeleton to `TaskCard`'s separate `--radius-md`, then reverted per user feedback: not worth two radius variants on the primitive just to paper over `TaskCard` predating it. The mismatch stays exactly what it already was — the tracked open question above about whether `TaskCard` moves onto `Card`

---

### 24.4 Radio (`primitive-radio`)

**Depends on:** § 24.1 (`Button`) reviewed and approved first.

`documentation/DESIGN-TOKENS-BY-COMPONENT.md` § 4.4 gives the starting point only — expand into a full token block as part of this task: `--radio-*`, 22px, `--radius-full`, 11px inner dot at `--color-primary`.

- [x] Expand the § 4.4 row into a full Layer-3 token block, then build `components/Radio` per the checklist above. Single controlled radio (`checked`/`onChange`/`label`/`disabled`), same minimal shape as the existing (pre-migration, unstyled-native) `Checkbox` — not a `RadioGroup`, since nothing consumes this yet and building group/exclusivity management with no caller would be speculative. Unlike `Checkbox`, the native `<input>` is visually hidden and a sibling `<span>` renders the custom 22px ring + 11px dot (`:checked`/`:disabled`/`:focus-visible` driven off the real input via sibling selectors), since the artboard's radio is fully custom-styled, not the browser default `Checkbox` left in place
- [x] Stories: unchecked, checked, disabled, disabled+checked
- [x] Fixed a click bug found in Storybook review: `.dot` (the visual circle, absolutely positioned over the real input) had no `pointer-events: none`, so it intercepted every click before it reached the actual `<input>` — nothing ever toggled when clicking the visible circle itself. Clicking the label text still worked (native `label[for]` behavior bypasses the stacking order), which is why this wasn't obvious from the code alone.
- [x] User then found they could check but not uncheck a radio in Storybook — expected native behavior (a lone radio can only go unchecked→checked by click; it's only ever unchecked by a *different* radio in the same group getting checked), but exposed a real gap: `Radio` had no `name` prop at all, so it couldn't form a real native group even if two were rendered side by side. Added `name?: string` (passed straight to the `<input>`) and a `Group` story (two `Radio`s sharing a `name`, local `useState` picking between them) so the exclusive-selection behavior is actually verifiable in Storybook
- [x] Review in Storybook — **approved**
- [ ] No existing raw `<input type="radio">` or circular-radio UI found in the app to integrate — the closest existing analogs (`EnergyPicker`, `LocationPicker`, `DurationPicker`, `PriorityPicker`) are pill-shaped single-select groups that map to Chip (§ 24.6) instead. Leave unintegrated until a real call site needs this shape.

---

### 24.5 Switch (`primitive-switch`)

**Depends on:** § 24.1 (`Button`) reviewed and approved first.

`documentation/DESIGN-TOKENS-BY-COMPONENT.md` § 4.4 starting point: `--switch-*`, 44×26 track `--radius-full`, 20px knob on `--color-bg-surface` + `--shadow-sm`.

- [x] Expand the § 4.4 row into a full Layer-3 token block, then build `components/Switch` per the checklist above. Same hidden-native-input + styled-sibling pattern as `Radio` (applied the `pointer-events: none` fix on the visual layer from the start, learned from Radio's Storybook bug) — `<input type="checkbox" role="switch">` for correct a11y semantics, sibling `track`/`knob` spans driven off `:checked`/`:disabled`/`:focus-visible`
- [x] Stories: off, on, disabled, disabled+on
- [x] Review in Storybook — **approved**
- [ ] No existing toggle-switch markup found in the app to integrate. Leave unintegrated until a real call site needs one.

---

### 24.6 Chip (`primitive-chip`)

**Depends on:** § 24.1 (`Button`) reviewed and approved first.

`documentation/DESIGN-TOKENS-BY-COMPONENT.md` § 4.4 starting point: `--chip-*`, 34px, `--radius-xs`, selected = `--color-primary-tint` fill + `--color-primary` text, border transparent.

- [x] Expand the § 4.4 row into a full Layer-3 token block, then build `components/Chip` per the checklist above. Unlike `Radio`/`Switch`, this is a plain `<button>` (no native form-control equivalent for a chip, and the existing pill-picker call sites already use `<button aria-pressed>`) — props are `label`, `selected`, `onClick`, `disabled`, plus an optional `icon` slot since the real call sites (`EnergyPicker`, `LocationPicker`) render an icon beside the label
- [x] Stories: unselected, selected, disabled
- [x] Review in Storybook — **approved**
- [x] **Finding:** on closer inspection, `EnergyPicker.tsx`/`DurationPicker.tsx`/`PriorityPicker.tsx` render a *joined segmented row* (buttons butted together, `margin-left: -1px`, only first/last corners rounded, one shared border ring, always exactly one selected) — structurally and semantically `SplitGroup` (§ 24.8, "mutually exclusive"), not `Chip` (separate gapped pills, "pick any"). Only `LocationPicker.tsx` (deselectable — can toggle off to none) actually matches `Chip`'s shape. Per user decision, deferred all four together rather than integrating `LocationPicker` alone at the time — resolved once `SplitGroup` was built: see § 24.8 for the actual integration of all four (three onto `SplitGroup`, `LocationPicker` onto `Chip`)

---

### 24.7 ListRow (`primitive-list-row`)

**Depends on:** § 24.1 (`Button`) reviewed and approved first.

`documentation/DESIGN-TOKENS-BY-COMPONENT.md` § 4.4 starting point: `--list-row-*`, 44px min, `--radius-md`, selected = `--color-primary-tint`, 8px leading dot.

- [x] Expand the § 4.4 row into a full Layer-3 token block, then build `components/ListRow` per the checklist above. Props: `title`, `meta?`, `selected?`, `onClick`, `disabled?`. **Correction after user re-checked the artboard:** the leading dot isn't selected-only — every row has one, just muted (`--color-border-input`) when unselected and recolored to accent (`--color-primary`) when selected; originally built as conditional-on-selected only, fixed to always render and just swap `--list-row-dot-bg`/`--list-row-dot-bg-selected`
- [x] Stories: default, selected, with/without leading dot (now both stories show the dot, just recolored), plus a no-meta variant
- [x] Review in Storybook — **approved**
- [x] **Finding:** `TaskTreeItem.tsx`'s row turned out not to match `ListRow`'s shape — no selection state at all, a leading expand/collapse chevron instead of a selection dot, and trailing inline progress text ("12 / 30 min") instead of a meta line stacked below the title. `TaskCreationPage.tsx`'s `CreatedTaskRow` (parent-task picker) is the clean fit — title/meta/`selected` matches the artboard's own "1 selected" example almost exactly. Per user decision: integrate `CreatedTaskRow` only; `TaskTreeItem` stays as its own thing rather than stretching `ListRow`'s API with generic leading/trailing slots to force a fit. See § 24.12 for reconsidering `TaskTreeItem`'s own design instead.
- [x] Integrate `ListRow` into `TaskCreationPage.tsx`'s `CreatedTaskRow` — now a thin wrapper composing the priority/duration/energy/context fields into `ListRow`'s single `meta` string. Deleted the now-dead `.taskRow`/`.taskRow:hover`/`.taskRowSelected`/`.taskTitle`/`.taskMeta` CSS.

---

### 24.8 SplitGroup (`primitive-split-group`)

**Depends on:** § 24.1 (`Button`) reviewed and approved first.

`documentation/DESIGN-TOKENS-BY-COMPONENT.md` § 4.4 starting point: `--split-*`, 44px, outer `--radius-md`, 1px `--color-border-input` seams, selected = `--color-primary-tint`.

- [x] Expand the § 4.4 row into a full Layer-3 token block, then build `components/SplitGroup` per the checklist above. Generic over a string-literal type (`SplitGroupOption<T>[]`, `value: T`, `onChange: (value: T) => void`) so it slots into each picker's own value type (`EnergyLevel`, priority number-as-string, etc.) without a cast. Same joined-segment CSS technique as the existing (pre-migration) `EnergyPicker`/`DurationPicker`/`PriorityPicker` — negative-margin overlap, first/last-child radius — since that's exactly the shape being formalized
- [x] Stories: 2-way and 3-way splits, one segment selected, disabled
- [x] User checked whether icon+label segments (as in `EnergyPicker`'s real pills) would work — they didn't yet: `SplitGroupOption` had no icon field. Added an optional `icon` (rendered above the label, matching `EnergyPicker`'s current vertical icon-over-text layout), switched `.segment` from a fixed 44px `height` to `min-height` so icon segments can grow past it, and added a `WithIcons` story
- [x] Review in Storybook — **approved**
- [x] Integrate at existing call sites: `ThemeToggle.tsx`'s 3-way Light/Auto/Dark control — first made into a thin wrapper around `SplitGroup`, then deleted outright per user follow-up once it was clearly zero-value (no real caller, not atomic). **Finding while deleting it:** `documentation/DESIGN-TOKENS-BY-COMPONENT.md` § 3.3 shows `ThemeToggle` was originally spec'd as a *different* construction entirely — a tinted track with an inset selected pill, no shared borders — distinct from `SplitGroup`'s joined-seam shape; that design was never actually built, and wrapping `ThemeToggle` around `SplitGroup` used the wrong one. No live impact today since there's no caller, but flagged in § 23 and § 3.3 for whoever builds the real theme control. `ThemePreviewToggle.tsx`'s 2-way Light/Dark toggle is Storybook-docs tooling only, not app UI — left as-is, optional/lower priority.
- [x] Also (found during § 24.6's `Chip` integration pass): `EnergyPicker.tsx`, `DurationPicker.tsx`, and `PriorityPicker.tsx` were joined segmented rows — the same shape as this component, not `Chip`. Integrated all three onto `SplitGroup` here instead. `DurationPicker`/`PriorityPicker`'s `value` is a `number`; `SplitGroup` is generic over `T extends string`, so both map `String(value)`/`Number(val)` at the boundary rather than widening the primitive to accept numbers for two callers. `EnergyPicker` supplies its existing `EnergyIcon` per option via `SplitGroup`'s new `icon` slot. Deleted the now-dead joined-segment CSS (`.group`/`.button`/`.selected`/`.levelLabel` and friends) from all three
- [x] `LocationPicker.tsx` (the one genuine `Chip` call site among the four) integrated onto `Chip` at the same time. Note: this is a real visual change, not just a token swap — `LocationPicker` previously rendered the same *joined* segmented shape as the other three (icon-above-label, taller pills), but `Chip`'s artboard shape is a fixed 34px single-row pill, so the icon moved from above the label to beside it and the pills are now separate with gaps instead of joined seams. This follows directly from `LocationPicker` being the deselectable/"pick any" one — flag if the shorter, gapped-pill look doesn't read right at this call site.

---

### 24.9 InlineMessage (`primitive-inline-message`)

**Depends on:** § 24.1 (`Button`) reviewed and approved first.

`documentation/DESIGN-TOKENS-BY-COMPONENT.md` § 4.4 starting point: `--message-*`, `--color-bg-surface`, `--radius-md`, 7px status dot in `--color-success` / `--color-error`.

- [x] Expand the § 4.4 row into a full Layer-3 token block, then build `components/InlineMessage` per the checklist above. Props: `status` (`"success" | "error"`), `children: ReactNode` (not `string` — `TaskCreationPage`'s "Adding as subtask of **X**" call site needs embedded markup, not plain text). `role="alert"` for error, `role="status"` for success
- [x] Stories: success, error
- [x] Review in Storybook — **approved**
- [x] Added a third `status: "info"` (muted dot, `role="status"`) — two of the six flagged call sites (`TaskCreationPage`'s subtask notice, `InProgressBlock`'s prompt) turned out to be neutral banners, not success/error, which the § 4.4 spec's two-status design didn't cover
- [x] `TaskCreationForm.tsx`'s "Title is required" is **not** an `InlineMessage` call site after all — it's rendered through `TextInput`'s own `error` prop (§ 24.2), which is the correct place for a field-level validation message (linked via `aria-describedby`); wrapping it separately would duplicate/conflict with that
- [x] Integrated: `ResultsSlide.tsx`'s "Failed to load results" (error); `InProgressPage.tsx`'s fetch-failure message (error); `TaskDetailPage.tsx`'s top-level fetch-error and the `actionError` start/split-failure banner (both error; the "Loading…" text stayed plain, not a status message); `TaskCreationPage.tsx`'s save-failure error and "Adding as subtask of…" banner (now `info` — previously an ad hoc `--color-primary-tint` pill, now the standard surface+dot treatment, a real visual change worth a look) — wrapped both in a small `.notice` div since `InlineMessage` doesn't take a `className` and the old classes carried the bottom margin. Also found and fixed `TasksPage.tsx`'s identical fetch-error text, which wasn't in the original candidate list.
- [x] **Left `InProgressBlock.tsx`'s "Finish this task or mark it complete…" prompt as plain text, not integrated:** it renders inside a `Card`, and `Card`/`InlineMessage` share the same `--color-bg-surface` background — nesting one inside the other would make the message pill invisible (no contrast against its own container). Revisit if `Card` or `InlineMessage` ever gets a way to differentiate nested surface levels.
- [x] Deleted now-dead `.error`/`.subtaskNotice` CSS from every touched file (`ResultsSlide`, `InProgressPage`, `TaskDetailPage`, `TaskCreationPage`, `TasksPage`)

---

### 24.10 Sheet / Modal (`primitive-sheet-modal`)

**Depends on:** § 24.1 (`Button`) reviewed and approved first.

`documentation/DESIGN-TOKENS-BY-COMPONENT.md` § 4.4 starting point: `--sheet-*`, `--radius-xl` top corners, `--shadow-lg`, `--motion-medium` entry.

- [x] Expand the § 4.4 row into a full Layer-3 token block, then build `components/Sheet` per the checklist above. Props: `open`, `onClose`, `title?`, `children`. Bottom-anchored backdrop+panel (`role="dialog"`, `aria-modal`, Escape-to-close, backdrop-click-to-close — same interaction shape as `ConfirmDialog`), rounded top corners only (`--sheet-radius`), capped at `--sheet-max-height` with the content area scrolling internally past that (`flex: 1; min-height: 0; overflow-y: auto`, the same pattern §22.2 established for page-level scroll containers). No exit animation designed, matching the spec's singular "motion-medium **entry**" wording and `ConfirmDialog`'s own precedent — the panel unmounts immediately on `open: false`, entry is a CSS `@keyframes` slide-up.
- [x] **Correction after user review:** first pass added a close (`X`) button that isn't in any artboard mockup — none of § 9a/§9b's sheet or menu states show one, dismissal is scrim/Escape/grabber/row-tap only. Removed it (and the now-unused `Close` icon asset it required). Also fixed: the header row rendered unconditionally even with no `title`, reading as an oversized empty band — now the header doesn't render at all when `title` is omitted, and its top padding dropped from `--sheet-pad-y` (24px) to `--space-3` (12px) so the title bar reads as a compact label, not another content block
- [x] **Finding:** the task's own premise ("no dedicated overlay markup exists yet") was stale — `components/ConfirmDialog` (built in §12, already Layer-3 migrated with its own `--confirm-dialog-*` group) is a real backdrop+panel overlay already in production use across `RankingPage`/`InProgressPage`/`TasksPage`. Decided these are two distinct primitives, not a case of Sheet replacing or being built on ConfirmDialog: `ConfirmDialog` is a small centered choice-prompt built on `Card`, `Sheet` is a bottom-anchored free-form-content panel matching the artboard-table's `--radius-xl`-top-corners spec — same "distinct primitive, open question whether the older one migrates onto it" relationship §24.3 already established between `Card` and `TaskCard`, left open here too rather than decided
- [x] Per CLAUDE.md's Design-tokens rule 5 (a literal in two Layer-3 groups gets promoted to a Layer-2 role), promoted `ConfirmDialog`'s backdrop scrim literal to a new Layer-2 role `--color-scrim`; repointed `--confirm-dialog-backdrop-bg` at it too. Initially declared this mode-independent (a single `rgb(0 0 0 / .45)`) since no design existed to check it against — **corrected once the user supplied `documentation/Tendril Select component.png`** (see below): `--color-scrim` is actually mode-dependent, `rgb(46 42 38 / .38)` light / `rgb(0 0 0 / .58)` dark, the same warm-ink-tinted formula `--shadow-*` already uses rather than flat black — now declared in all three theme blocks, matching `test/tokens.parity.test.ts`'s existing guard
- [x] Stories: Default (open, titled), Closed, NoTitle, ScrollableContent (20-row list, exercises the internal-scroll cap)
- [x] Review in Storybook — **approved**
- [ ] No dedicated overlay markup exists yet **for this specific replacement**. `TaskDetailPage.tsx`'s Split action uses a native `window.prompt("Name the new parent task:")` — the nearest analog, but replacing it means designing the input flow inside a sheet, not just swapping a container. Treat as a follow-up decision when this task starts, not a mechanical integration — not done as part of this pass.
- [x] **Revised once the user supplied the real Select artboard** (`documentation/Tendril Select component.png`, § 9a–9c — see § 24.13, now unblocked) confirming what `Sheet` is actually for: `Select`'s mobile listbox presentation, composed as-is with no bespoke overlay code of its own. The artboard's own bottom-sheet spec (§9c) revealed three real gaps against what had been built with no spec to check against:
  - Added a grab handle (`--sheet-grabber-*` tokens: 36×4px, `--radius-full`, `--color-border-input`) — decorative/`aria-hidden` (Escape stays the one accessible dismiss path, since there's no close button — see the correction above), but functionally live: tap or drag down past an 80px threshold dismisses, via `pointerdown`/`pointermove`/`pointerup` on a `touch-action: none` row, matching the artboard's "grabber still dismisses" / "drag the grabber down" behavior
  - Added a scrim fade-in (`@keyframes sheet-scrim-in`, `--motion-fast`) — was appearing instantly
  - Added safe-area-aware bottom padding on the scrollable body (`calc(var(--sheet-pad-y) + env(safe-area-inset-bottom))`) so the last row doesn't sit under a home indicator, same `env()`-direct approach §22.2 already used
  - Changed `--sheet-max-height` from an invented 85vh to 70vh, now grounded in the artboard's own `--select-sheet-max-h` value (no other consumer existed yet to conflict with the change)
  - Confirmed via user decision: these stay in the generic `Sheet` (not bespoke to `Select`) so every future sheet consumer gets them for free. **Correction once § 24.13 was actually implemented:** the artboard's `--select-sheet-*`/`--select-grabber-*` tokens turned out unnecessary rather than needing their own mirrored Layer-3 declarations - since `Select`'s mobile branch composes `<Sheet>` as a real component, `Select.module.css` never draws that chrome itself, so there's no second CSS module referencing `Sheet`'s tokens for rule 6 to even apply to. See § 24.13 for the actual token set `Select` ended up with
- [x] **Correction after user review of § 24.13's mobile presentation:** `--sheet-max-width` (480px, my own invented cap - no artboard basis, unlike `--sheet-max-height` which is now spec-grounded) kept the panel from filling a container wider than 480px even though `Select` composes `Sheet` for any container up to 767px wide. Real bottom sheets go edge-to-edge by convention (unlike a centered modal, which is exactly why one gets a width cap and the other shouldn't have copied that pattern) - removed the token and the `.panel` rule referencing it entirely, rather than just raising the number
- [x] **Correction, same review:** `Sheet`'s `.body` had no persistent scroll affordance - a `--sheet-max-height: 70vh` cap has no way to guarantee a partial "peek" row the way `Select`'s own fixed-238px desktop menu can, so a long list inside a sheet gave no hint it was scrollable beyond whatever the OS's auto-hiding scrollbar happened to show. Added `--sheet-scrollbar-thumb`/`--sheet-scrollbar-radius` and a persistent styled scrollbar (`scrollbar-width`/`scrollbar-color` for Firefox, `::-webkit-scrollbar*` for Chromium/Safari) rather than an auto-hide-dependent default - see § 24.13 for the parallel fix on `Select`'s own desktop menu and the alternatives considered (a bottom fade-gradient overlay was the other option, not chosen since it needed a sticky-positioning trick that couldn't be visually verified without running Storybook)

---

### 24.11 Skeleton (`primitive-skeleton`)

**Depends on:** § 24.1 (`Button`) reviewed and approved first.

Added after § 24.3 (`Card`): `ResultsSlide.tsx`'s loading placeholder (shimmer bars inside a `Card`) is currently one-off, feature-local CSS (`ResultsSlide.module.css`'s `.skeletonLine`/`.skeletonTitle`/`.skeletonMeta` + `@keyframes shimmer`) rather than a shared primitive — formalize it so any future loading state reuses the same shimmer treatment instead of re-implementing it.

Not in `documentation/DESIGN-TOKENS-BY-COMPONENT.md` — no artboard reference for this one; derive the token block from `ResultsSlide`'s existing shimmer implementation (gradient sweep over `--color-border`, `1.4s` cycle) rather than a design doc.

- [x] Designed the token block and added it to `tokens.css` under `/* Skeleton — components/Skeleton */`: `--skeleton-height` (1rem default), `--skeleton-radius` (`--radius-sm`), `--skeleton-bg`/`--skeleton-bg-highlight` (`--color-border` / `color-mix(in srgb, var(--color-border) 50%, transparent)`, matching the gradient sweep exactly), `--skeleton-duration` (1.4s) — all lifted directly from `ResultsSlide`'s existing values, nothing new invented
- [x] Built `components/Skeleton` — a single bar (`width?`/`height?` props, both plain CSS strings passed through inline `style`, since arbitrary per-instance sizing is the component's entire job and doesn't belong in the shared module CSS). `width` defaults to 100%, `height` defaults to `--skeleton-height` via CSS rather than a JS default, so it themes automatically
- [x] Stories: Default, Narrow (45% width), CustomHeight, ComposedLines (reproduces `ResultsSlide`'s exact three-`Card` loading layout)
- [ ] Review in Storybook — **approved**
- [x] Integrated at `ResultsSlide.tsx`: replaced the two `<div className={...skeletonLine/-Title/-Meta}>` elements with `<Skeleton width="70%" />`/`<Skeleton width="45%" height="0.75rem" />`; deleted `.skeletonLine`/`.skeletonTitle`/`.skeletonMeta`/`@keyframes shimmer` from `ResultsSlide.module.css` (kept `.skeletonList`, the flex wrapper around the three `Card`s — that's layout, not the primitive's concern). Also updated `Atomic/Card`'s own `Skeleton` story to compose the new primitive instead of its static inline-styled bars — aliased the import to `SkeletonBar` in that file since the story itself is already named `Skeleton` (a Storybook export, not renameable without changing the story's URL)

---

### 24.12 Reconsider `TaskTreeItem`'s row design (`task-tree-item-redesign`)

**Do after:** § 87 (the `Text` component). The row's title and progress text should use `Text` instead of new size tokens.

Added during § 24.7 (`ListRow`): `TaskTreeItem.tsx`'s expandable row (leading chevron, title, trailing inline progress, no selection state) doesn't match `ListRow`'s shape (leading dot, title + stacked meta, selectable) or any other migrated primitive, so it was deliberately left out of that integration rather than force-fit. Since it's the only remaining un-migrated "row" in the task list/tree UI, decide whether it should be redesigned to align with `ListRow` (or a variant of it) or is legitimately a distinct shape (a disclosure row, not a selectable list item) that just needs its own Layer-3 tokens.

- [ ] Compare `TaskTreeItem`'s row against `ListRow` and the artboard and decide: adapt `ListRow` (e.g. generic leading/trailing slots), give `TaskTreeItem` its own small token-driven primitive, or leave it as a pre-migration component like `TaskCard`
- [ ] Whichever direction — migrate `TaskTreeItem.module.css`'s `.row`/`.indicator`/`.title`/`.progress` off direct Layer-2 references

---

### 24.13 Redesign `Select` (`select-redesign`)

**Do after:** § 87 (the `Text` component). `Select` is a control whose option text stays in its own CSS, but it should take its sizes from the type scale § 87 settles, not add new size tokens.

Added after user review of the DROPDOWN/SELECT artboard section. `documentation/DESIGN-TOKENS-BY-COMPONENT.md` § 3.4 already anticipated this and lays out two options that were never turned into a task: (a) keep the native `<select>`, migrate only the closed-field styling onto `--select-*` tokens (cheap, no custom open-menu — the doc's own "correct choice for now"); (b) replace it with a fully custom listbox matching the artboard's open state exactly (18px radius menu, 40px rows, `--color-primary-tint` selected row, `--shadow-md`) — real cost: keyboard handling, focus trapping, positioning.

User wants a third direction beyond either of those: the **same** `Select` component opening as a dropdown on desktop and as a **bottom sheet** on mobile, composing § 24.10's `Sheet` with no additional work for the developer integrating `Select` — its external API doesn't change.

**Unblocked:** the user supplied the real design, `documentation/Tendril Select component.png` (§ 9a "Desktop — anchored combobox, ≥768px", § 9b "Mobile — bottom sheet, <768px", § 9c "Anatomy and spec"). Not yet implemented — this is design intake only; §24.10 (`Sheet`) was revised against this artboard's § 9c first (see its entry above) since that dependency needed to be current before this task starts for real.

**What the artboard specifies, for whoever picks this up:**
- Breakpoint is `min-width: 768px` — a media query in the component itself, not a token (per the artboard's own footer note: "the presentation switch itself is not a token"), with the same option list and the same selection callback behind both presentations
- Single selection, no search field, text-only rows for now — row is a 3-slot grid (leading/label/trailing) at a fixed height so an icon or second line can land later without changing it
- Desktop: menu anchored under the trigger, `--radius-lg` (22px) with 6px padding so `--radius-md` (16px) rows sit concentric — an explicit, deliberate divergence from § 3.4's original 22px-menu/12px-row pairing; rows are 40px, capped at 5.5 visible rows (238px) so a partial row hints more below, native scrollbar; selected row is `--color-primary-tint` fill/`--color-primary` text/trailing check, hover is plain `--color-bg-page` (the tint belongs to selection only, not hover)
- Mobile: composes `Sheet` (see § 24.10's revision) — rows go to 52px (above the 44px floor) on touch; row tap both selects and dismisses
- `--select-border-hover` (`--color-text-disabled`) and `--select-option-bg-hover` (`--color-bg-page`) are both new roles not in § 3.4's original block
- Caret is the app's own glyph at 10px, rotating 180° on open over `--motion-fast`
- Artboard's own open offer, not yet taken: icon/two-line row variants for § 9c, or a keyboard-interaction map for the combobox — ask for these if/when needed rather than inventing them now

- [x] Decided the responsive-switch mechanism: a real JS branch between two genuinely different JSX trees (not a CSS-only visibility toggle), since the two presentations are structurally different — an absolutely-positioned menu vs. composing `Sheet`'s own backdrop/focus/Escape machinery — not just restyled
- [x] **Correction after user review:** first pass measured `window.matchMedia('(min-width: 768px)')` — the browser *viewport*, not `Select`'s own rendered width, so a `Select` squeezed into a narrow column on an otherwise-wide screen would have kept rendering the desktop menu. The artboard's own "min-width: 768px" line reads as a viewport media query out of context, but the actual intent (confirmed by the user) is container-based. Replaced `useIsDesktopViewport()` with `useIsWideContainer(ref)` (`components/Select/useIsWideContainer.ts`) — a `ResizeObserver` on `Select`'s own wrapper element (`useLayoutEffect`, to size before first paint rather than flash mobile-then-desktop). Colocated in `Select`'s own folder rather than a shared `src/hooks/` location — no second consumer exists yet, and the repo's existing hooks (`useTheme`, `useTokenValue`) are already colocated with their one owner, not centralized. Added a `NarrowContainer` story (a 320px-wide wrapper inside the normal full-width canvas) specifically to make this verifiable in Storybook, since the previous viewport-toolbar-based approach couldn't actually exercise the "narrow container, wide screen" case at all. `Select`'s external API (`options`/`value`/`onChange`/`label`/`placeholder`/`disabled`) is unchanged, confirmed by `TaskCreationForm.tsx`'s context picker (the one real call site) needing zero code changes
- [x] **Correction after user review:** selected-row label read as `font-weight: 600` in the first pass; the artboard's anatomy section explicitly says "label in `--color-primary` at 500" — fixed to 500
- [x] **Finding, changes the plan above:** since `Select`'s mobile branch composes `<Sheet>` as a real React component rather than restyling sheet-shaped markup of its own, it never needs `--select-sheet-*`/`--select-grabber-*`/`--select-scrim` tokens at all — `Sheet`'s own `Sheet.module.css` already applies `--sheet-*` to the chrome it renders, and `Select.module.css` never touches that DOM. This isn't a rule-6 violation (there's no second CSS module referencing the first's tokens - there's no second CSS module involved at all for that chrome), so the planned token duplication was unnecessary; dropped it. `Select`'s own Layer-3 group covers only the trigger, the desktop menu, and the option rows (which the mobile branch also uses, passed as `Sheet`'s `children`)
- [x] Expand `--select-*` into the full Layer-3 block, replacing § 3.4's original block entirely — merged the artboard's abbreviated "new/changed" table with § 3.4's original full block for the properties the artboard didn't restate (`--select-bg-disabled`, `--select-fg-disabled`, `--select-label-fg`), plus new `--select-empty-*`/`--select-skeleton-*` tokens (not in either spec - needed once the empty/loading states below were built, no artboard token reference existed for them, derived from `Card`'s own title/meta text-role pattern and its `Skeleton` story's plain-bar treatment respectively, since the real animated `Skeleton` primitive is still §24.11, not yet built)
- [x] **Finding:** while adding `Select`'s Layer-3 group, discovered `layer3.test.ts`'s group-discovery regex silently skips any group whose header comment spans multiple lines - it never matches `/* Name — components/Dir` when free text and a line break follow before the closing `*/`. This wasn't just a risk for the new `Select` group: `ConfirmDialog`'s existing header (written in §24.10... actually §12) has always been multi-line, meaning `ConfirmDialog` has been silently absent from every `layer3.test.ts` assertion since it was created - the guardrail was never actually checking it. Fixed both by splitting the header into a clean single-line `/* Name — components/Dir */` followed by the explanatory prose as its own separate comment - `ConfirmDialog`'s CSS turned out already clean (no failures surfaced). Test count went 27 → 31 (2 new groups × 2 assertions) confirming both are now genuinely checked. Did not fix the regex itself (out of scope) - a handful of older groups (`NavBar`, `FAB`, `Carousel`, `Button`, `TextInput`, `Card`, `Radio`, `Switch`, `Chip`) still get a garbled *label* in their test descriptions from unrelated later inline comments bleeding into the match, but their `dir` capture (the part that actually gates the assertions) is unaffected - cosmetic only, left alone
- [x] Simplified the artboard's "three-slot grid (leading/label/trailing)" row to two slots (label + trailing checkmark) - the leading icon slot has no current content and no committed design (the artboard's own closing note offers icon/two-line variants only if asked for later), so reserving a column for it now would be exactly the "design for a hypothetical future requirement" CLAUDE.md's minimal-footprint guidance warns against. Adding a leading slot later doesn't risk reflowing anything already built, since row height is set by `--select-option-height`/`-touch`, not by which slots are populated
- [x] Kept the previous native-`<select>` behavior of `placeholder` as a real selectable row (picking it clears the value), not just a hint - the artboard doesn't show this state explicitly but the existing call site (`TaskCreationForm`'s "No context" option) depends on it
- [x] Added `loading?: boolean` and `emptyTitle?`/`emptyDescription?` props to cover the artboard's empty ("No lists yet" card, § 9a/§9b) and loading (three skeleton bars) states, shown in place of the option list in both presentations - not in the original four-prop set, but the artboard explicitly mocks both states and they weren't reachable any other way. Empty text is caller-supplied (defaults to a generic "Nothing to choose from") rather than hardcoded, since "No lists yet" is specific to one call site's domain (`TaskCreationForm`'s list/context picker) and a primitive in `src/components/` can't know that copy
- [x] Built the desktop anchored-combobox presentation: absolutely-positioned menu (`top: 100%` of the trigger's own container, `--space-1` gap), `aria-activedescendant` keyboard pattern (focus stays on the trigger the whole time; Up/Down move a highlighted index, Enter/Space selects, Escape/outside-click/Tab close) rather than moving real DOM focus onto each option - the standard ARIA combobox approach, and simpler than focus-trapping a `role="option"` list that was never meant to be individually tabbable
- [x] Built the mobile presentation composing `<Sheet open title={label}>`, passing the same row-list renderer (touch-height variant) as `Sheet`'s `children`; a row tap calls `onChange` then `onClose` together, matching "tap selects and dismisses"
- [x] Fixed `Select.stories.tsx`'s pre-existing `@storybook/react` import (should be `@storybook/react-vite`, same defect flagged elsewhere in this file for other `.stories.tsx` files) while rewriting it
- [x] Stories: Default, WithPlaceholder, Focused and Open (both via the same ref-based programmatic-click/focus wrapper `TextInput.stories.tsx` established, not a hidden prop), LongList (7 options, exercises the 5.5-row scroll cap), Empty, Loading, Disabled, NarrowContainer (see the correction above — proves the switch tracks container width, not viewport width). No dedicated `Hover` story - `:hover` can't be reliably simulated outside a real pointer, consistent with no other component in this repo attempting one. Dropped the originally-added `meta.parameters.viewport` custom sizes once the mechanism turned out container-based, not viewport-based — they'd have demonstrated the wrong thing
- [x] **Correction after user review:** the option row's selected-label weight and the trigger's own label treatment both read wrong against the artboard:
  - Selected row was `font-weight: 600`; the anatomy note explicitly says "label in `--color-primary` at 500" — fixed to 500
  - `--select-label-size`/`--select-label-fg` were `--font-size-micro` (11px)/`--color-text-body`, following the anatomy note's literal "11px/500" - but the artboard's actual rendered "List" label is bold and body-sized, not a tiny muted caption. This is the exact same tension `TextInput`'s own redesign (§ 24.2) already hit and resolved against the same artboard set: the small annotation captions use `--font-size-micro`, but a real field label doesn't. Fixed to `--font-size-label`/`--color-text-strong`, matching `--input-label-*`'s already-corrected values exactly (weight was already 500, matching `TextInput`'s label - only the size/color tokens were wrong)
- [x] **Correction after user review:** the desktop menu's long-list scroll had no indication of overflow beyond an OS-default scrollbar (easy to miss, and on the mobile Sheet path there's no "peek row" cut at all - see § 24.10's parallel fix on `Sheet` for why the sheet needed its own version of this). Added `--select-scrollbar-thumb`/`--select-scrollbar-radius` and a persistent styled scrollbar on `.menu`, same treatment as `Sheet`'s `.body` fix
- [x] **Root cause found via live Storybook inspection (user shared a URL), not guessing from screenshots:** the trigger was rendering at ~18px tall instead of 48px - a real bug, not a styling nuance. Traced via `getComputedStyle`/`document.styleSheets` in the running page: `--select-height` resolved to an empty string even on `:root` itself, while every other `--select-*` token declared after it in the same block resolved fine. Cause: the group's own explanatory comment contained the prose `no --select-sheet-*/--select-grabber-*` - the `*/` in the middle of that sentence is a literal CSS comment-close token, so it terminated the `/* ... */` comment early. Everything from that point until the parser resynchronized (landing cleanly at the next real declaration, `--select-radius`) was silently dropped by the browser - which happened to be exactly the `--select-height` line, sitting right at the boundary. Fixed by rewording the comment (`--select-sheet-*` or `--select-grabber-*`, no adjacent `-*/`) so no literal `*/` appears in prose; grepped the rest of `tokens.css` for the same `[A-Za-z0-9_-]*/` shape and found no other occurrence. This is very likely also why the "still off" trigger read wrong in the previous review round - a collapsed-height trigger would look broken regardless of what else was fixed
- [x] Review in Storybook — **approved**
- [x] **Follow-up after § 24.11 (`Skeleton`) landed:** `Select`'s `loading` state predated `Skeleton` and had its own bespoke, non-shimmering bars (`--select-skeleton-bg`/`--select-skeleton-radius`, a static `.skeletonBar` in `Select.module.css`) - exactly the duplication `Skeleton` exists to prevent. Migrated `Select`'s three loading rows onto `<Skeleton width="…" height="12px" />` and deleted the duplicate tokens/CSS; kept `.skeletonList` (pure layout, no color/radius) the same way `ResultsSlide` did

---

## 25. Centralized message service (`message-service`)

`InlineMessage` (`src/components/InlineMessage/`) is currently rendered inline, per-page, wherever a page needs to show a status/error/success message — each of `InProgressPage`, `ResultsSlide`, `TaskDetailPage`, `TasksPage`, and `TaskCreationPage` owns its own local state and renders its own `<InlineMessage>` independently. This works today but doesn't manage the case where a page (or an action within a page) might want to fire multiple messages in quick succession — there's no shared mechanism to queue them, dedupe, or prevent one message's render from stomping another's.

Evaluate whether `InlineMessage` should stay page-local or move behind a central message/toast service — a single place that owns a message queue, decides what's currently visible, and exposes a simple `notify(status, text)`-style API that any page or feature can call instead of managing its own local state.

- [ ] Audit every current `InlineMessage` call site (`InProgressPage`, `ResultsSlide`, `TaskDetailPage`, `TasksPage`, `TaskCreationPage`) and characterize each usage: is it a one-shot page-load error, a transient action-result toast, or something that could plausibly overlap with another message on the same page?
- [ ] Decide whether a central queueing service is actually warranted yet, or whether it's premature given current usage is all single-message-per-page — per `CLAUDE.md`'s "smallest footprint" guidance, this should be raised as an explicit trade-off (uncertainty about future needs) rather than assumed
- [ ] If warranted: design the service's shape (a React context + provider vs. a standalone singleton store), its queue/collision behavior (replace, stack, or dismiss-then-show-next), and how a page opts in to firing a message through it (a hook, e.g. `useMessageQueue()` or `notify()`)
- [ ] If warranted: migrate existing call sites one at a time, removing each page's local message state as it's migrated
- [ ] Update `documentation/ARCHITECTURE.md` recording the decision either way (centralize now, or explicitly defer with the reasoning)

---

## 28. Task status transition audit (`transition-audit`)

Prompted by the snooze bug found and fixed in §12 (`POST /api/tasks/:id/snooze` set `lastSuggestedAt` but left `status: "in_progress"` untouched, so the in-progress block never actually cleared — silently contradicting `ARCHITECTURE.md`'s own User Flow doc, which lists snooze as a way to resolve the block). Audit every action that changes a task's status or otherwise affects the in-progress block, to catch similar gaps before they ship rather than after.

- [ ] `Start` (`PUT /api/tasks/:id` → `status: "in_progress"`, wired from `TaskDetailPage` and `RankingPage.handleStartTask`) — confirm every call site is blocked when another task is already `in_progress`, and that no path can leave two tasks `in_progress` at once
- [ ] `Snooze` (`POST /api/tasks/:id/snooze`) — verify the fix end-to-end from both `RankingPage` and `InProgressPage`: the block clears on the next `/api/rank` call, and the task is correctly suppressed for the recency window afterward rather than immediately re-suggested
- [ ] `Complete` (`PUT /api/tasks/:id` → `status: "completed"`) — verify completing the in-progress task clears the block immediately on the next `/api/rank` call; re-check once §13 (Cascading Task Completion) lands, since a cascade could interact with this
- [ ] `Delete` (`DELETE /api/tasks/:id`, both `childAction` values, with and without children) — verify deleting the currently in-progress task clears the block, and that no child is left with a `parentId` pointing at a deleted task
- [ ] Record the resulting status-transition expectations (status before → action → status after, and whether the in-progress block clears) in `ARCHITECTURE.md`'s Task status section, so future actions can be checked against a written table instead of re-discovered by testing

---

## 30. Tasks and ranking results in the client store (`ranking-optimistic-updates`)

The rest of the task data, and ranking results, move into the client data store (§ 56, in `done/56-tech-client-data-store.md`): `data/tasks.ts` and `data/ranking.ts`, as planned in `documentation/techDesign/client-data-store/hld.md` § Later moves. Task create is already there.

Today every page that reads tasks still fetches them itself (`TasksPage`, `TaskDetailPage`, `InProgressPage`, `LoadingGate`), and so does `RankingPage` for ranking results. `RankingPage`'s start, complete, snooze and delete wait for the backend and then call `refreshAfterMutation()`, which resets every slide to `idle` and re-runs `/api/rank` for the slide on screen: a full reload rather than a local update. If the call fails, the page catches the error and does nothing, so the user isn't told. `TasksPage`'s delete (§ 29) is optimistic, with its own "Something went wrong" dialog.

The HLD decided the direction: an action removes the completed, deleted or started task from the slide on screen and invalidates `["rank"]`, so other slides refetch when the user next views them, and `refreshAfterMutation()` goes away. A failed call opens the central failure dialog (§ 31), and its refresh refetches the active queries.

- [ ] Decide snooze: remove the task from the slide on screen like the other actions, or only invalidate and let the slide refetch (snoozing changes the ranking order). The other actions are decided in the HLD (above)
- [x] Depends on § 31: the central failure mechanism is built (`DataStoreContainer` and `FailureDialog`)
- [ ] Move the task reads into `data/tasks.ts` (`["tasks"]`, and `["tasks", { status }]` for `getTasksByStatus`; HLD § Data in the store): `TasksPage`, `TaskDetailPage`, `InProgressPage` and `LoadingGate` read through it instead of calling `services/` and keeping the result in state
- [ ] Move start, complete, snooze and delete into `data/tasks.ts` as store mutations, for `RankingPage` and `TasksPage` alike. Apply the decided pattern to all four, replacing `refreshAfterMutation()` per action rather than leaving a mix. A failed call opens the central dialog instead of being caught and dropped (`RankingPage` today) or shown in a page's own dialog (`TasksPage` today; that's § 31's last item)
- [ ] Move ranking results into `data/ranking.ts` (`["rank", contextId ?? "all", params]`), shown only while fresh (HLD § Loading and refetching)
- [ ] API: validate `POST /api/tasks` before tasks move into the client store (§ 56; see `documentation/techDesign/client-data-store/hld.md` § Later moves). Required fields and their types/values give a 400. `id` must be a UUID. A retry with the same `id` and the same data returns the existing row with 200, and the same `id` with different data, or an `id` owned by another user, is a 409 (never overwrite). `contextId` and `parentId`, when given, must belong to the user. Real-DB tests, and update `openapi.yaml` in the same commit. When it adopts the create contract, extract the shared create-outcome type and its response mapping (`created` → 201, `retry` → 200, `id_conflict` → 409) from `routes/contexts.ts` into `lib/`; `routes/contexts.ts` keeps `name_taken`, which only contexts have. Left in `routes/contexts.ts` in § 56 until a second endpoint shows the shape
- [ ] API: move `routes/tasks.ts` and `routes/rank.ts` onto `lib/validation.ts` (`parseJsonObject` for their `JSON.parse(...) as Record<string, unknown>` sites, four in `tasks.ts` and one in `rank.ts`, plus `isUuid` and `nonEmptyTrimmed` where they fit), so an invalid body is a 400 and a database error a 500, instead of one catch-all 400. The `tasks.ts` part can be done together with the validation item above
- [ ] API: `/api/rank` filters by `contextId` instead of the context name, and ranked tasks carry context ids instead of names (`task.contexts`). The page resolves names from the contexts store and passes them to `TaskCard` as props, so a renamed context (§ 42) needs no ranking refetch. Update `rankingService.rank()` and `RankingPage` to send the id. Real-DB tests, and update `openapi.yaml` in the same commit
- [ ] Build the Storybook `withDataStore` decorator (`documentation/techDesign/client-data-store/lld.md` § 10) with the first page story that reads the store, and replace the story-only `initialState` props on `TasksPage`, `TaskDetailPage` and `InProgressPage` with seeded stories
- [ ] Decide when ranking results (and tasks) are refetched while a page stays open (`documentation/techDesign/client-data-store/lld.md` § 13). A result that goes stale on screen isn't refetched by itself, because `staleTime` only marks it stale. Direction (user): no refetch while the user stays on the page; invalidate when the page regains focus after being away for a set time. TanStack's refetch-on-focus already refetches stale active queries, so decide whether the away threshold needs to differ from the 1-minute fresh window
- [x] `RankingPage` sets the parameters slide's fixed colour inline (`style={{ backgroundColor: "var(--color-slide-params)" }}`); move it into `RankingPage.module.css` through a Layer-3 token (e.g. `--ranking-page-params-bg: var(--color-slide-params)` in `tokens.css`), per `apps/web/CLAUDE.md` § Styling (only runtime values are inline) and § Design tokens (module CSS uses Layer 3 only). Found by the first harness review. Done in § 10.15: `--ranking-page-params-bg` in `RankingPage.module.css`
- [ ] `RankingPage` keeps a copy of store data in state: `prevContexts`, and each slide's context name and tint in `slides`. This breaks `apps/web/CLAUDE.md` § Server data ("no copy of store data in `useState`"). When ranking results move into the store, derive the slides from `useContexts()` during render and keep only per-slide ranking state, keyed by context id. Accepted in § 56 as interim; found by `/code-review` at its PR review
- [ ] Define the task types for the store, so the client ends with simple types. One `Task` type for the stored row. When the client creates a task, `data/` fills in the fields the server sets (`status: "pending"`, `priorityUpdatedAt`, `lastSuggestedAt: null`), so the optimistic create into the tasks cache (`documentation/techDesign/client-data-store/lld.md` § 13) holds a real `Task`. Fields only some endpoints add (`ancestors`, `hasChildren`) get their own types, and `contexts: string[]` goes with the rank item above. `useCreateTask().createTask` then returns a `Task` instead of the payload (interim since § 56, LLD § 9), and `CreateTaskPayload` is only the API's request body
- [ ] Replace `useTasksCreatedSince` (`data/tasks.ts`), which lists the Add tasks page's "added this session" tasks from the mutation cache, with a read from the tasks query (e.g. tasks created since the page opened), once the tasks query exists. Then remove the session-long mutation retention (`gcTime: Infinity` on the task create) once nothing reads it, and update `ARCHITECTURE.md` (§ Frontend, "Tasks created this session come from the mutation cache") and `documentation/techDesign/client-data-store/lld.md` § 9. Added after an external review of the § 56 work
- [ ] Last, once every page reads through the store: enforce "only `data/` calls `services/`" (`apps/web/CLAUDE.md` § Server data) for `src/features/` too, by extending `eslint.config.js` § Layer rules (`components/`, `entity/` and `domain/` are already covered, since § 56). Imports of `services/` are then allowed only from `src/data/`, `src/services/` itself and tests. Before it's turned on, move the types that pages, components and `src/domain/` import from `services/` (e.g. `ContextItem`, `CreateTaskPayload`) to `src/types/`, so the rule needs no exception for type-only imports, and drop `allowTypeImports` from the `domain/` rule. Lint must pass with the rule on. Added during § 56 at the user's request; it waits for this section because `TasksPage`, `TaskDetailPage`, `InProgressPage`, `LoadingGate` and `RankingPage` still call `services/` until their data moves here

---

## 31. General failed-backend-call handling (`backend-error-handling`)

Prompted by `TasksPage`'s optimistic delete (§29): rather
than build a bespoke "something went wrong, click OK to refresh" flow per
page/action, the app needs one general mechanism for handling a backend call
that fails (whether following an optimistic update or any other unexpected
failure) — notify the user once, in one consistent way, and refresh the
current page's data afterward.

The § 56 client store (in `done/56-tech-client-data-store.md`) changed this section's premise: pages no longer each own their fetch and register a way to refresh it. "Refresh the current page's data" means refetching the store's active queries, and the dialog opens for any store call that fails unexpectedly. A page that still calls `services/` directly isn't covered until its data moves into the store (§ 30).

- [x] Design where this mechanism lives. **Decided (user, in `documentation/techDesign/client-data-store/hld.md` § Failure path):** one `ConfirmDialog` with a single OK button, mounted once at the app root. The § 56 data layer opens it when a mutation fails unexpectedly. Built before § 56 moves contexts into the store. Rejected: each page rendering its own dialog until this section lands
- [x] Decide the notification UX. **Decided (user):** show the user an error message, and refresh the page after they confirm it (the current `TasksPage` MVP behaviour). This is the failure path for § 56's optimistic store updates. Rejected: a dismissible toast that refreshes in the background
- [x] Decide what "refresh the current page" means generically. **Decided (user, same HLD):** refetch the active queries in the § 56 store, so pages don't register their own refetch functions. It's a data refetch, not a page reload, so form input survives
- [x] Build it: the root-mounted failure dialog and the way the § 56 data layer opens it, with tests and a Storybook story (Depends on § 59: React test setup). Designed in § 56's LLD, `documentation/techDesign/client-data-store/lld.md` § 3 (decided, user), with no LLD of its own. Built as `DataStoreContainer` and a presentational `FailureDialog` (story under `Atomic/Dialogs/`)
- [ ] Migrate `TasksPage`'s failed-delete handling onto this mechanism: drop its own "Something went wrong" dialog, so a failed delete opens the central one. The central dialog opens only for calls that go through the store, so this comes with task delete moving into `data/tasks.ts` (Depends on § 30)
- [x] Update `ARCHITECTURE.md` recording the decision (§ Frontend, "Failed backend calls")

---

## 32. Analytics and error tracking setup (`analytics-setup`) — deferred, low priority

Not needed while the app has a single dev user and no production
deployment. Once production deployment is under consideration, add a way
to track usage events and errors (e.g. a client-side analytics/error-
tracking SDK, or a lightweight self-hosted event log) so real usage
patterns and failures are visible instead of only discoverable by manual
testing.

- [ ] Decide on a provider/approach once this becomes relevant (a hosted product analytics tool, a self-hosted event log, or piggybacking on whatever error-tracking service is chosen for the backend) — no research done yet, intentionally deferred
- [ ] Once §31 (general failed-backend-call handling) exists, wire it to also emit an error event through this mechanism, so failures are visible in aggregate and not just shown to the one user who hit them

**Trigger:** production deployment is actually being planned, or the "single dev user" assumption elsewhere in the task files stops holding.

---

## 36. Naming consistency lint (`priori-name-lint`)

Prompted by §10.5 (the loading screen still said "Priori"). Add a check that catches this class of drift automatically instead of relying on it being noticed by eye.

**Updated scope:** the app's name is currently the placeholder "TempAppName" (see `CLAUDE.md`'s Naming section — "Tendril" turned out to already be in use elsewhere and is being replaced). The lint should flag both stray "Priori" and stray "Tendril" as product-name text in `apps/web`, outside their correct uses: "Priori Engine" (the backend, unaffected by the rename) and internal identifiers deliberately left alone by the TempAppName pass — the `--tendril-*` CSS custom-property prefix, the `Tendril.tsx` icon component and its import, and the `'tendril-theme'` localStorage key. §10.5 and the `LoadingScreen.tsx` wordmark/label are already fixed (now read "TempAppName"), so the check should start clean today.

- [ ] Add a check (a small Node script, or a `grep`-based check wired into an existing lint/CI step) that scans `apps/web` for the standalone words "Priori" and "Tendril" (case-insensitive, word-boundary match so "Priority"/"prioritize" aren't false positives) and allow-lists "Priori Engine" plus the specific internal identifiers listed above
- [ ] Decide whether it runs as part of `npm run typecheck`/`npm test`, a dedicated `npm run lint:naming` script, or a pre-commit hook
- [ ] Fix any occurrence the check turns up in `apps/web` (rename to "TempAppName", except the allow-listed cases)
- [ ] Once §41 (real-name integration) lands, update the check's target string from "TempAppName" to the real name

---

## 37. Alpha Readiness — Friends & Family Deploy (`alpha-readiness`)

Collects everything blocking, or worth doing before, inviting friends and family to a live Alpha. This is a dashboard cross-referencing other sections, not a separate source of truth — check a line here once its target section/item is actually done there.

**Must resolve — existing work:**
- [x] §10 Known Bugs — every item closed (§10.1 duplicate context option, §10.3 Carousel dot lag, and §10.5 "Priori" on the loading screen are all resolved, see `TASKS-DONE.md` § 10)
- [ ] §34 Auth — friends/family need individual accounts and separated data, not the single dev user
- [ ] §36 (+ §10.5) Naming consistency lint — clean before external eyes see it

**Should do — existing deferred work whose trigger just got met by "we're deploying":**
- [ ] §16's "Gate or remove `/docs` and `/openapi.yaml`" bullet — its stated trigger ("`apps/api` is deployed anywhere reachable outside localhost") is now met
- [ ] §16's "Revisit CORS" bullet (`Access-Control-Allow-Origin` hardcoded to `http://localhost:5173` in `lib/http.ts`) — same trigger
- [ ] §32 Analytics and error tracking — its trigger ("production deployment is actually being planned") is now met; at minimum decide the lightweight version so testers' failures are visible somewhere instead of only discoverable by asking them

**Nice to have, not blocking:**
- [ ] §35 Onboarding sequence — good first impression for people who've never seen the app, but the app is usable without it
- [ ] §18 App design review — worth a pass if time allows
- [ ] §31 General failed-backend-call handling — real testers will hit real failures; today only `TasksPage` has bespoke handling

**New work — see §38, §39:**
- [ ] §38 Deployment & production readiness
- [ ] §39 Alpha access control

**Feedback loop (already in progress):**
- [ ] Publish the "Priori Beta Feedback" Google Form (currently a draft) — leave its title/questions saying "Priori" for now rather than relabeling to the "TempAppName" placeholder; rename once for real once §41 lands with an actual name, instead of twice
- [ ] §40 In-app feedback link — decided: testers reach the form via a button in the app, not a manually-sent link

**Worth deciding, not yet scoped as its own task:**
- [ ] Minimal privacy/data notice for testers — informal is probably fine for friends & family, but worth deciding explicitly rather than skipping silently, since real (if informal) personal task data will be stored
- [ ] Backup/durability expectations for the production DB, now that it holds real user data instead of only seed/dev data

---

## 38. Deployment & production readiness (`alpha-deployment`)

Nothing in the repo currently deploys anywhere — confirmed by inspection: no Dockerfile, no CI/CD config, no hosting config, and no `.env` file at any level. Per `CLAUDE.md`'s "smallest footprint" guidance, this needs explicit decisions before implementation, not a default choice.

**Findings from the current codebase:**
- `apps/api/src/db/index.ts` falls back to `postgresql://localhost/priori_dev` when `DATABASE_URL` isn't set — no other env-driven config exists anywhere in the repo
- `apps/api/src/server.ts` hardcodes `PORT = 3001` and only has a `dev` script (`tsx watch`) — no compiled production start script
- `apps/web`'s services call relative paths (`/api/tasks`, etc.), which only resolve today via `vite.config.ts`'s dev-only proxy to `localhost:3001` — nothing serves API and web from the same origin in production, and nothing proxies between them
- `apps/api/src/lib/http.ts` hardcodes `Access-Control-Allow-Origin` to `http://localhost:5173` (tracked in §16, trigger now met — see §37)

**Decisions needed first:**
- [ ] Choose a hosting approach for `apps/api` (e.g. a small VM/PaaS like Render/Fly/Railway, or a serverless adapter) and for `apps/web` (static hosting — Vercel/Netlify/Cloudflare Pages — or served by the same host as the API)
- [ ] Choose a production Postgres (managed instance vs. self-hosted) — separate from the local dev DB `priori_dev`
- [ ] Decide how the web app reaches the API in production: same-origin reverse proxy (keeps the existing relative-path `fetch` calls unchanged) vs. an absolute API base URL baked in at build time (requiring every `fetch()` call site to be updated)

**Implementation, once the above is decided:**
- [ ] Add environment-driven config for whatever the chosen host needs (DB connection string, port, CORS origin) — currently only `DATABASE_URL` is env-driven
- [ ] Add a production build/start path for `apps/api` (compiled output + a `start` script, not `tsx watch`)
- [ ] Run `drizzle-kit migrate` against the production DB as part of the deploy step
- [ ] Wire the real CORS origin and gate `/docs`/`/openapi.yaml` per §16's now-triggered items
- [ ] Basic smoke test against the deployed instance before sending out invites (sign up, rank a task, complete a task, at minimum)
- [ ] Update `ARCHITECTURE.md` recording the hosting choice and the API-reachability decision
- [ ] Link the live app at the top of `README.md`, ahead of the Storybook link on the same line (`**▶ [Try the app](…)** · **▶ [Component library (Storybook)](…)**`), and make it the repo's website in the GitHub About box (`gh repo edit --homepage <url>`), replacing the Storybook URL there. The README is a portfolio piece, so both links stay at the top

---

## 39. Alpha access control (`alpha-access-control`)

**Depends on:** §34 (Auth) — this decides how auth is gated for the alpha, not whether auth exists.

Once auth exists, decide whether the Alpha is open signup or invite-only. An unlisted-but-public signup page is easy to build but means anyone who finds the URL can create an account and see the same unfinished app; friends-and-family testing usually wants a tighter gate.

- [ ] Decide the access model: invite codes, an allowlist of email addresses, or accept open signup on an unlisted URL
- [ ] If gated: implement the chosen mechanism (e.g. an `invited_emails` table checked at signup, or a shared invite code)
- [ ] Decide what a tester sees if they're not invited (a clear "alpha access only" message, not a generic error)
- [ ] Update `ARCHITECTURE.md` recording the decision

---

## 52. AI integration (`ai-integration`)

HLD: `documentation/techDesign/ai-integration/hld.md`. **Has an HLD: its LLD must be written and approved before implementation starts.** Project-wide foundation for AI features: Claude via `@anthropic-ai/sdk` in one `apps/api/src/ai/` module, structured output only (no tools), user input treated as data never instructions, opt-in consent with a Settings toggle, a strictly enforced per-user allowance, and metadata-only usage logging. First consumer: § 53.

**Blocked by:** § 34 (Auth). The allowance and consent are per user. The pricing research below is not blocked and can start now.

- [ ] **First: research AI pricing.** Per-model token prices, what one task-drafting call costs (typical and worst-case input, `max_tokens` output, with and without prompt caching), the Console's spend limits, and what an allowance per user per period would cost at expected usage. Leaning towards a low-cost model, since task drafting is a fairly simple extraction job; the research should confirm it's enough. Write the findings into the AI integration doc
- [ ] Decide the allowance period (daily, monthly or rolling) and size, from the pricing research
- [ ] Decide the app's single model, from the pricing research and the first feature's evaluation set (starting with the low-cost candidate)
- [ ] Check the Anthropic organisation's data retention settings, and whether the consent notice should mention them
- [ ] Write the LLD, `documentation/techDesign/ai-integration/lld.md` (API signatures, data objects, DB table structures, UI components), using the decisions above, and get it approved. Implementation starts only after approval
- [ ] Add `@anthropic-ai/sdk` to `apps/api`; record the provider decision in `documentation/ARCHITECTURE.md`
- [ ] `src/ai/client.ts`, `allowance.ts`, `inputHygiene.ts`
- [ ] DB migration: `users.ai_enabled`, `users.ai_consented_at`, table `ai_usage_events`
- [ ] `routes/ai.ts`: `GET /api/ai/status`, `PATCH /api/ai/settings`; documented in `openapi.yaml`
- [ ] Real-DB tests for allowance: concurrent reservations never exceed the limit, refunds on provider error, period boundaries
- [ ] Web: `aiService.ts`, `useAiStatus`, `AllowanceIndicator`, `AiConsentNotice`, with Storybook stories
- [ ] "Use AI" toggle in Settings. Needs a Settings page (§ 23 and § 44 are deferred); build a minimal one if neither exists yet
- [ ] Set a monthly spend limit in the Anthropic Console before any deployment (§ 38)

---

## 54. User provisioning: extract `provisionDefaultContexts` (`user-provisioning-impl`)

LLD: `documentation/techDesign/user-provisioning/lld.md`. The plan was written and archived under § 7 (`TASKS-DONE.md`), but never implemented: `seed.ts` still inlines the default-context insert, and `provisionDefaultContexts` doesn't exist. Per the design's Verification section, the extraction can land on its own ahead of auth. § 34 then wires it into the signup path.

- [ ] Add `apps/api/src/db/provisioning.ts` with `DEFAULT_CONTEXTS` and `provisionDefaultContexts(db, userId)`. Insert the default contexts in their list order in one statement, as `seed.ts` does, so their `creation_order` follows that order (§ 10.11)
- [ ] Make `seed.ts` a thin caller: insert the user, check the row came back, call `provisionDefaultContexts`
- [ ] Real-DB tests in `apps/api/test/db/provisioning.test.ts`: a fresh user gets all four default contexts; calling it twice doesn't duplicate rows; another user's contexts are untouched
- [ ] Manual check: `npm run db:seed` on a clean DB gives the same result as today
- [ ] Check the design's Approach snippet against the current `contexts` columns (`slide_index` was added in § 14 and dropped in § 10.11, `creation_order` is assigned by Postgres)

---

## 62. Don't send a create whose referenced context failed to save (`skip-orphan-creates`) — low priority

Split out of § 56 (decided, user). `documentation/techDesign/client-data-store/lld.md` § 5 and § 9: a task create queued behind a context create in the shared scope is still sent after that context create fails. After `name_taken` it's redirected to the existing context (`resolveContextId`). After a technical failure, though, the queued task is sent with the failed context's id, so the server rejects it on the foreign key. The context's failure has already opened the central dialog, so the second failure adds nothing the user sees. It's a request that can't succeed. The cached list can't detect this: the optimistic row stays in it until the dialog's refresh lands, which is after the queued task has been sent.

- [ ] Record the ids of context creates that failed with a technical error, in the same per-client map as the merges (LLD § 6), and have a dependent create's `mutationFn` stop without sending when its context id is one of them
- [ ] Decide what the stopped create reports: an error through the central handler (one dialog, already open) or a silent cancel. The user's task input is lost either way, as it is for any failed save today
- [ ] Tests: a task queued behind a context create that fails with a 5xx is never sent; one queued behind `name_taken` is sent to the existing context
- [ ] Update LLD § 5 and § 9 to describe the built behaviour

---

## 65. API response shape: review what the backend hands to the frontend (`api-response-shape`)

Found during § 56. The routes send database rows as they are: `select()` and `.returning()` with no column list, passed straight to `json(res, …)`. So every column reaches the client. For contexts that includes `userId` and `createdAt`, which the web app never reads; `userId` is always the caller's own id. The task routes do the same with `tasksTable`. No recorded decision is behind it; the `Context` schema in `openapi.yaml` documents the fields as they come out. On the web side, `toContextItem` (`apps/web/src/services/contextService.ts`) picks the fields the client uses, so the cache holds one shape whatever the server sends.

The goal is a decision that defines how every entity, including future ones, is handed from the backend to the frontend.

**Possible benefits of tightening** (a public shape per entity, sent on purpose):
- The response is a deliberate contract. A new column (an internal flag, an audit field) never reaches clients by accident, and `openapi.yaml` describes exactly what's sent.
- Client-side pick-the-fields mappers such as `toContextItem` could become redundant: if the API guarantees the shape, `services/` can return the response as is.
- Smaller responses, and nothing a client could start depending on by mistake (e.g. `userId`).
- Server-only fields stay on the server, which matters more once authentication (§ 34) and more than one user arrive.

**Possible disadvantages:**
- One more piece of code per entity on the server (a column list or a mapper) to keep in step with the schema and `openapi.yaml`.
- A field the client later needs has to be added to the public shape on purpose, not just read.
- Removing `userId` or `createdAt` changes the documented contract, so every client, the API tests and the spec change together.
- Dropping the client mapper means the cache shape depends on the server keeping its promise. Keeping it costs little and guards against a server change, so whether it goes is part of the decision, not automatic.

**Discussions, one per entity.** Each looks at which fields reach the client today, which a client needs, the benefits and disadvantages above for that entity, and what the web side does with the response:
- [ ] Contexts: `GET /api/contexts`, `POST /api/contexts` (201 and the 200 retry), and the `name_taken` 409 body that carries a row. Includes whether `toContextItem` stays
- [ ] Tasks: every `/api/tasks` response, including computed fields such as `hasChildren`
- [ ] Rank results: `/api/rank`, whose tasks come through the engine and carry engine fields (e.g. `task.contexts`, explanations), and `inProgressTask` (overlaps § 30's switch to context ids)
- [ ] Errors: the error body shape (`{ error, code?, ...extra }`, LLD § 1) and which errors may carry a row
- [ ] Any endpoint added before this is picked up (there is no users endpoint today; § 34 and § 54 may add one)

**Outcome:**
- [ ] Write the decisions and the implementation steps in `documentation/techDesign/api-response-shape/hld.md`, linked from this section, and get it approved. It covers the rule for every entity (how a public shape is defined, where it lives in `apps/api/src/`, how `openapi.yaml` follows it), the decision per entity, and whether client mappers stay
- [ ] Record the decision in `documentation/ARCHITECTURE.md`: what was decided, why, and the alternatives rejected
- [ ] Write the rule for future entities into the best-practice docs, so a new entity follows it without rereading this section: the response contract next to the create contract in `guidelines/STORE_BEST_PRACTICES.md` § 8, a hard rule in `apps/api/CLAUDE.md` (e.g. "a route never sends a database row as it is"), and the guide's § 12 "Adding an entity" checklist
- [ ] Implementation, as the HLD's steps set out: the routes, `openapi.yaml` in the same commit, real-DB tests that a response carries exactly the public fields, and removing client mappers if the HLD decides they go

---

## 84. Keep `openapi.yaml` in sync with the API automatically (`openapi-sync-check`) — low priority

`apps/api/CLAUDE.md` § API Documentation tells the agent to update `apps/api/openapi.yaml` in the same commit as any endpoint change. That's a guide, and nothing enforces it. This section adds a sensor, so a mismatch fails deterministically instead of depending on the agent remembering. It takes over § 16's "Spec/route sync check" and "Publish docs outside the running server" items, whose triggers are set aside: the user decided to do them now.

**Priority:** low. It comes after § 76 (verify the client data store in the running app), § 30 (tasks and ranking results in the client store) and § 38 (deployment) in this file.

- [ ] Decide the approach and record it in `documentation/ARCHITECTURE.md` § API Layer › Documentation (which today says the spec is kept in sync by hand), with the rejected alternatives:
  - **a. A sync test.** Compare the routes the server handles (method + path) with the paths and methods in `openapi.yaml`, and fail on any mismatch in either direction. The docs handler's own routes (`GET /docs`, `GET /openapi.yaml`) and the `OPTIONS` preflight in `server.ts` are excluded by name, since they aren't API endpoints. Today's router has no route list: `server.ts` tries each handler in `routes/*.ts`, and each matches paths itself. So this needs a declared route table that both dispatch and the test read, which changes how every handler is registered
  - **b. Generate the spec from request/response schemas** (e.g. zod), so the code is the single source and drift can't happen. A larger change. Weigh it against the request validation planned in § 30 (`POST /api/tasks` validation, and moving `routes/tasks.ts` and `routes/rank.ts` onto `lib/validation.ts`'s hand-written helpers) and in bugs § 10.13 and § 10.14 (`TASKS-BUGS.md`), which validate `POST /api/tasks` and the rank body. Those come first, so choosing this means rewriting the hand-written request checks that exist by then as schemas; the business rules themselves don't change
  - **c. A "routes changed but `openapi.yaml` didn't" file check** with an opt-out line, like `.claude/hooks/check-tasks.sh`. Cheapest, but gives false positives on refactors that don't change the API, and doesn't catch a spec that was edited wrongly
- [ ] Implement the chosen approach, with a test that fails on a deliberately undocumented route and on a documented route that doesn't exist
- [ ] Run it in CI (`.github/workflows/pr-checks.yml`), in the `api` job or its own job. A new job must be added to the "main: PR checks required" ruleset, or a red check won't block the merge
- [ ] Optional: run it in a commit or push hook for fast feedback to the agent, only if it runs in a few seconds
- [ ] Once it's enforced, shorten "Keep the spec in sync" in `apps/api/CLAUDE.md` § API Documentation to a pointer at the check
- [ ] After the sync check is in place: publish Swagger UI for `apps/api/openapi.yaml` to GitHub Pages on every push to `main`, next to the published Storybook, by extending `.github/workflows/storybook-pages.yml`, and link it from the README. It publishes only a spec that has passed the sync check (run the check in the workflow before deploying). A Pages site deploys one artifact, so both builds go into it (e.g. Storybook at the root as today, Swagger UI under `/api/`), and the workflow's `paths` filter gains `apps/api/openapi.yaml`. The Pages build needs a relative spec URL: `routes/docs.ts`'s initializer loads `/openapi.yaml` from the domain root, which 404s on a project Pages site (`/PrioriEngine/`). Update the workflow's name and header comment; the comment's "`tasks/TASKS-TECH.md` § 57" is already wrong (§ 57 is in `TASKS-DONE.md`), so cite § 57 and § 84 by number only. Publishing the spec doesn't conflict with § 16's "Gate or remove `/docs` and `/openapi.yaml`": the spec is already public in this repo, so that item covers only access to the deployed API's endpoints

**Verified by:** CI turns red on a throwaway branch that adds an undocumented route, and on one that documents a route the server doesn't handle.

---

## 86. Split `ARCHITECTURE.md` into an overview and one page per part (`architecture-split`)

`documentation/ARCHITECTURE.md` is 427 lines in one file, and most work only needs the part it touches. The structure was agreed with the user: an overview of how the parts fit together, and one page each for the engine, the API and the web app, matching the three area `CLAUDE.md` files. Move text without rewording it, so the diff is easy to review, in its own PR.

- [ ] Keep `documentation/ARCHITECTURE.md` at its path as the overview: Product Purpose, Current State, Repository Structure, Full-Stack Request Flow, User Flow, Development Workflow, Out of Scope, and the task rules the engine, API and web share (Priority semantics, Deadlines in projects, Task status, Cascading task completion). Add an index of the part pages that maps each section that moved to its new page, so references in archived `tasks/done/` files (which stay unchanged) still lead somewhere
- [ ] Create `documentation/architecture/engine.md` (Engine Pipeline with its four stages, and Task JSON), `documentation/architecture/api.md` (API Layer and Database) and `documentation/architecture/web.md` (Frontend, and Context theming). Each keeps its entries' decisions, forces, rejected alternatives and superseded entries
- [ ] Update the live references to moved sections: the root and area `CLAUDE.md` files, `documentation/` (HLDs, LLDs and the other design docs), `guidelines/`, the code comments in `apps/web/src/styles/tokens.css` and `apps/web/src/index.css`, `apps/api/openapi.yaml`, `apps/web/README.md`, and the open items in `tasks/TASKS-*.md` (e.g. § 84 records its decision in § API Layer › Documentation). `grep -rn "ARCHITECTURE.md" --exclude-dir=node_modules --exclude-dir=done .` lists them
- [ ] Give the engine pipeline one home: `packages/engine/CLAUDE.md` § Engine pipeline and `ARCHITECTURE.md` § Engine Pipeline both describe the four stages. Keep the description in `architecture/engine.md` and leave the guide what an agent needs while editing the engine, with a pointer to the page. Found by the second harness review
- [ ] Change the rule in root `CLAUDE.md` § Architecture Documentation: a decision goes on the page of the part it belongs to, and on the overview only when it spans parts. Point each area `CLAUDE.md` at its own page. This is a process rule, so record it in `documentation/PROCESS.md` in the same commit, with the alternatives rejected (one big file; one file per decision). Then trim the user's memory note "Record decisions when settled", which names `documentation/ARCHITECTURE.md` as where decisions go, to the preference alone (record decisions once settled, not mid-discussion). Found by the second harness review

---

## 87. A `Text` component for all text styling (`text-component`)

Text is styled in each component today: 8 shared size roles (`--font-size-*`) and per-component `*-size` tokens in 42 places, plain sizes in 14, and weights as plain values (30) except `--button-weight`. Readability on small screens would mean a media query in every component, and sizes in `px` ignore the text size the user sets on their phone or browser. Agreed with the user at the second harness review: one atomic `Text` component owns size, weight, line height and text color, and feature and entity components use it instead of font tokens. Priority: third in this file (see the priority line), so less text styling accumulates for it to replace; the sections that would add text styling first carry a "Do after § 87" note.

- [ ] Record the inconsistency this section closes: `apps/web/src/styles/DesignTokens.mdx` line 42 says font sizes and weights aren't tokenized, while `apps/web/CLAUDE.md` § Design tokens, step 2, gives each component a size token, and the code follows the guide for sizes and the docs page for weights. Both are left as they are until this section rewrites them
- [ ] Write the HLD in `documentation/techDesign/text-component/hld.md` and get it approved. It covers: the variants (e.g. `heading`, `title`, `label`, `body`, `meta`, `caption`), each with its size, weight and line height; the tones (e.g. `strong`, `body`, `muted`, `primary`), each mapped to a color role so light and dark mode keep working; an `as` prop for the element; how text adapts to the screen (media queries, mobile first) and, where a component appears at very different widths, to its container (container queries), or fluidly (`clamp()`); moving the scale from `px` to `rem` so the user's text size setting applies; controls whose text the browser paints (`Button`, `TextInput`, `Select`, `Chip`), which keep their size in their own CSS from the same scale, at 16px or more on phones so iOS doesn't zoom on focus; and which components move onto `Text`, in what order
- [ ] Write the LLD and get it approved
- [ ] Build `components/Text` with its Layer-3 group and stories (every variant and tone, light and dark, a narrow and a wide viewport), one component at a time per `AGENTS.md`
- [ ] Move the components onto `Text`, a few per PR, removing their `*-size` tokens and `--button-weight` as they go
- [ ] Rewrite the rules once it's in use: `apps/web/CLAUDE.md` § Design tokens (step 2 no longer lists a font size; text outside `components/` uses `Text`), `DesignTokens.mdx` line 42, and `documentation/DESIGN-TOKENS-BY-COMPONENT.md` where it gives components font sizes. Record the decision in `ARCHITECTURE.md` with the rejected alternatives (font tokens in every component; no font tokens at all)
