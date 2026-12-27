# Component Best Practices

Permanent reference. Applies to all React components in this project, regardless of feature.

---

## Two Component Types

Before writing any component, decide which type it is. Never mix them.

| | Presentational | Page / Container |
|---|---|---|
| **Suffix** | none | `Page` or `Container` |
| **Inputs** | props only | props + may own state |
| **Outputs** | `on*` event callbacks | event callbacks or direct handler calls |
| **State** | only for internal display tracking (open/closed, hover) — and only when truly necessary | owns business/async state: fetch results, loading flags, errors |
| **Data fetching** | never | yes — via hooks or directly |
| **Storybook story** | yes | optional |

**Default to presentational.** Promote to Container only when a component genuinely needs to own state that has no meaning to its parent. Promote to Page when it owns a full route's state.

---

## Data Flow

**Props in, events out** is the default contract for all presentational components.

- Presentational components never reach outside themselves for data.
- State is the exception, not the default. A component that needs `useState` for anything beyond visual display (e.g. open/closed, hover) is accumulating logic that belongs in a Container.
- Business state — API responses, loading, errors, user session data — always lives in a `Page` or `Container`.

---

## Naming

### Presentational
No suffix. Name describes what it renders.

| Artifact | Convention |
|----------|-----------|
| Component file | `PascalCase.tsx` |
| Props interface | `{ComponentName}Props` |
| Story file | `PascalCase.stories.tsx` |
| Component folder (if multi-file) | `PascalCase/index.ts` |

### Page
One per route. Owns the full page's async and business state.

| Artifact | Convention |
|----------|-----------|
| Component file | `{Name}Page.tsx` |

### Container
Mid-level. Owns state or fetch logic but is not a full page. Use sparingly — most components should be presentational.

| Artifact | Convention |
|----------|-----------|
| Component file | `{Name}Container.tsx` |

---

## Props

- Props interface named `{ComponentName}Props`, defined above the component — never inline.
- Callbacks named `on{Event}`: `onSubmit`, `onChange`, `onSelect`.
- Boolean props: use affirmative adjectives or `is`/`has` prefix — `loading`, `explain`, `isDisabled`.
- Visual variants are a string union prop with a default, not booleans: `flavor?: "flat" | "outlined"`, not `outlined?: boolean`. A third variant then extends the union instead of changing the API. Each variant is its own CSS class.
- Pass data, not IDs. A component receives what it needs to render, not a key to look it up.
- More than ~5 props is a signal to consider splitting the component.

---

## Directory Structure

```
src/
  components/          # base primitives — domain-agnostic, candidates for reuse anywhere
    Select/
      Select.tsx
      Select.stories.tsx
  features/
    <page-name>/       # one directory per feature page (e.g. ranking/)
      ComponentName/
        ComponentName.tsx
        ComponentName.stories.tsx
```

- Each component lives in its own directory named after it.
- Stories and assets sit inside that same directory, not in a separate top-level folder.
- Base primitives go in `src/components/`. They must be domain-agnostic.
- Feature-specific components go under `src/features/<page-name>/`. The feature is the page, not the component.
- A feature component needed by a second feature moves to `src/entity/` if it represents a domain entity (e.g. a task), or to `src/components/` if it has no domain knowledge.

---

## Storybook

- Story files, titles, callbacks and controls: `apps/web/AGENTS.md` § Storybook. Stories of pages that read the store: `apps/web/guidelines/STORE_BEST_PRACTICES.md` § 10.
- Individual stories use PascalCase named exports: `export const WithError = ...`.
- Stories use shared fixture data — never inline invented values.
- Stories cover all meaningful prop states, including edge cases (empty lists, long strings, error states).

---

## Accessibility

- All components must pass Storybook's a11y addon checks at **critical** and **serious** severity before being considered done.
- Every interactive element must have an accessible name — use `htmlFor`/`id` to associate labels with inputs, or `aria-label` where no visible label exists.
- Do not leave a11y violations as "to fix later". Address them in the same session the component is built.
