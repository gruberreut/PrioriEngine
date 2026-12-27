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
| **State** | only for internal display tracking (open/closed, hover) — and only when truly necessary | owns UI state (form fields, open dialogs, carousel position); reads server data from the store |
| **Data fetching** | never | only through `data/` hooks, never `services/` or `fetch` |
| **Storybook story** | yes | optional |

**Default to presentational.** Promote to Container only when a component genuinely needs to own state that has no meaning to its parent. Promote to Page when it owns a full route's state.

---

## Data Flow

**Props in, events out** is the default contract for all presentational components.

- Presentational components never reach outside themselves for data.
- State is the exception, not the default. A component that needs `useState` for anything beyond visual display (e.g. open/closed, hover) is accumulating logic that belongs in a Container.
- Server data lives in the store, never in component state. A `Page` or `Container` reads it, with its loading flag, through a `data/` hook, changes it by calling a function the hook returns, and re-renders when the store changes. Rules: `apps/web/guidelines/STORE_BEST_PRACTICES.md`. Pages that still fetch for themselves move to the store with § 30.

---

## Naming

### Presentational
No suffix. Name describes what it renders.

| Artifact | Convention |
|----------|-----------|
| Component file | `PascalCase.tsx` |
| Props interface | `{ComponentName}Props` |
| Story file | `PascalCase.stories.tsx` |
| Component folder | `PascalCase/`, with no `index.ts`: re-exports aren't allowed |

### Page
One per route. Connects the store to the page's components, and owns the page's UI state.

| Artifact | Convention |
|----------|-----------|
| Component file | `{Name}Page.tsx` |

### Container
Mid-level. Owns UI state or reads the store, but is not a full page. Use sparingly — most components should be presentational.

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

### When to extract a component

While working on a component, tell the user when a block in it is ready to become its own component. Any one of these is enough:

- It has its own distinct set of props and could stand alone.
- The same pattern appears in more than one component.
- It's complex enough to hide the parent's structure.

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
