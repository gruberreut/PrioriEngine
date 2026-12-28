# apps/web — AGENTS.md

Guidance for the web frontend (`apps/web`). Cross-cutting rules (naming, approval policy, task tracking, branch workflow, decision records) live in the root `AGENTS.md`.

Before changing a design here, run `node scripts/decisions/decision-index.mjs --area web` and read the records that apply. The architecture is in `apps/web/ARCHITECTURE.md`.

## Lint must pass

After any change in `apps/web`, `npm run lint -w @priori/web` (eslint with `--max-warnings 0`, plus stylelint) must exit 0 before the work is complete. Warnings fail it too. Fix the cause rather than disabling a rule; if a rule genuinely doesn't fit, raise it with the user first.

CI runs lint, build and tests on every PR. Lint doesn't type-check, so also run `npm run build -w @priori/web` (`tsc -b`) after changes that move or rename exports.

## Commands

Run from the repository root.

```bash
npm test -w @priori/web            # vitest run
npm run test:coverage -w @priori/web
npm run lint -w @priori/web        # eslint (zero warnings) + stylelint (src/**/*.css)
npm run lint:css -w @priori/web    # stylelint only
npm run build -w @priori/web       # tsc -b (type-check) + vite build; there is no separate typecheck script
```

## Component Implementation Policy

- Implement one component at a time, and start the next only after the user approves the current one.
- Components take props as inputs and give `on*` callbacks as outputs. State is only for internal display tracking, and only when needed.
- Every component is either Presentational (no suffix) or a Page/Container (explicit suffix), never both. Before creating one, read `apps/web/guidelines/COMPONENT_BEST_PRACTICES.md`, which has the distinction and the naming conventions.

## Web frontend layout (`apps/web/src/`)

```
components/   — generic UI primitives with no domain knowledge (Select, Checkbox, Icon, Breadcrumbs)
entity/       — domain-aware components that represent a core entity and are shared across features (TaskCard)
features/     — feature-specific components that live inside one feature and are not shared
types/        — data shapes shared across layers (Task, ContextItem; see § Shared types)
services/     — API clients (rankingService, taskService), all through apiFetch
data/         — the client data store: core/ wiring, then one module per entity (see § Server data)
domain/       — pure domain rules shared by data/ and components: no React, no I/O (isContextNameTaken)
styles/       — tokens.css (design tokens), token tests, and the token docs pages (DesignTokens.mdx, ColorStory.mdx, ComponentTokens)
assets/       — SVG icons and static files
```

**Entity components** (`src/entity/`) are components that represent a domain entity (e.g. a Task) and are naturally reused across multiple features. They are domain-aware but not feature-specific. When a component shows signs of becoming an entity component — it is being imported from a second feature, or a future task explicitly plans to use it outside its origin feature — flag this and propose moving it to `src/entity/` before the second use is implemented.

## Layers

Put each piece of logic in the layer that owns it:

- **`services/`**: HTTP calls, and turning API rows into the app's types. Nothing else.
- **`domain/`**: rules about the data itself, true however it's shown. Examples are validation, duplicate checks, and rules the client checks before the server does (`isContextNameTaken`). No React, no I/O, and no display terms such as colors, palettes, labels or layout.
- **`data/`**: the store. It caches, writes optimistically, merges and invalidates. It holds data as the server defines it, in the server's order, and never reshapes it for a screen.
- **Components**: everything that's only for display, such as picking a color, formatting or grouping for one view. If one component uses it, it stays in that component. If several do, it goes in a UI utility next to them, in `components/` or the feature folder.

ESLint enforces which folder may import which (`eslint.config.js` § Layer rules). Whether something is a display concept or a domain rule can't be linted: check it against this section when writing an LLD and when reviewing.

## Shared types

- Never re-export: export a type or value where it's declared, not through another module. ESLint enforces this.
- Data shapes (entities, API requests and responses, parameters passed between layers) live in `src/types/`, one file per entity (`task.ts`, `context.ts`), and every layer imports them from there.
- A component's own API (its props, and option types its callers pass, such as `ButtonVariant`) stays exported from the component.

## Server data

Server data (contexts now; tasks and ranking results later) goes through the client data store: the TanStack Query cache, `src/data/core/` for the shared wiring, and one `src/data/<entity>.ts` module per entity. `src/data/core/` is built (`apiFetch` lives in `services/`, the `QueryClient` and `DataStoreContainer` in `data/core/`), and so are `data/contexts.ts` and task create and reading one task (`useTask`) in `data/tasks.ts`. The rest of tasks, and ranking results, come with § 30. Hard rules:

- Only Page/Container components call `data/` hooks. Presentational components get props and `on*` callbacks, and never import from `data/`.
- Only `data/` calls `services/`. Only `data/`, the app root, the Storybook decorator and tests import `@tanstack/react-query`.
- No copy of store data in `useState`, no "plus what I created" lists, no deduping or merging server data in components, and no mirroring request status in state.
- Components never catch backend errors and never use `mutateAsync`. User-correctable errors come from the hook's return value; technical errors go to the central dialog.
- Pure domain rules (no React, no I/O) live in `src/domain/` (see § Layers).

The full rules and their reasons are in [`apps/web/guidelines/STORE_BEST_PRACTICES.md`](guidelines/STORE_BEST_PRACTICES.md), and the design in `documentation/techDesign/client-data-store/lld.md`.

## Tests

Tests sit next to the file they test, as `<name>.test.ts` or `<name>.test.tsx`. Vitest runs them in the `node` environment by default, which fits plain logic tests.

A test that renders React opts into jsdom with this comment as its first line:

```tsx
// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
```

- Query the way a user finds things: `getByRole` with an accessible name first, then `getByLabelText` or `getByText`. Avoid test ids and class names.
- Drive interaction with `userEvent` (and `await` it), not `fireEvent`.
- Import `describe`, `it`, `expect` and `vi` from `vitest`; there are no globals. `test/setup.ts` unmounts rendered trees after each test.
- Example: `src/components/ConfirmDialog/ConfirmDialog.test.tsx`.

## Storybook

Every component has a story file next to it; only Pages and Containers may go without one. `src/storybookRules.test.ts` checks this, the story titles, the callbacks and the `useState` rule below.

The user runs Storybook; never start it yourself (nor with `/run`). Use the running one, and if it isn't running, ask the user to start it.

**Look at each changed story before asking for a review:** in light mode, in dark mode and at 320px wide. Check that it shows what it's meant to demonstrate, and that new visuals match the existing ones.

### Story hierarchy

- **`Atomic/<ComponentName>`** — generic UI primitives in `src/components/` (e.g. Select, Checkbox, Carousel)
- **`Atomic/<Group>/<ComponentName>`** — a family of related primitives, grouped in the sidebar only; each keeps its own folder in `src/components/` (e.g. Atomic/Dialogs/ConfirmDialog and Atomic/Dialogs/FailureDialog). Each one's docs page names the others
- **`Entity/<ComponentName>`** — domain-aware shared components in `src/entity/` (e.g. Entity/TaskCard)
- **`Features/<Feature>/<ComponentName>`** — feature-specific components in `src/features/` (e.g. Features/Ranking/ParamsForm, Features/Tasks/DurationPicker)

Every callback prop logs to the actions panel: `argTypes: { onSelect: { action: "onSelect" } }` in `meta`, or `fn()` in its `args`.

### Story structure

Every story file must declare a `defaultArgs` object near the top of the file. It mirrors the component's prop defaults exactly — required props use a representative sample fixture; optional props with no component-level default are omitted. The first story uses `defaultArgs` directly, so every control in the controls tab shows a meaningful value. `Default` is a good name for it, but not required: a name that says which state it shows (`Unchecked`, `Off`) is fine too. `src/storybookRules.test.ts` checks `defaultArgs` and the first story, except for Pages, Containers and components without props.

All other stories spread `defaultArgs` and override only the prop(s) they demonstrate:

```ts
const defaultArgs = {
  task,
  explain: false,
  flavor: "outlined" as const,
  selected: false,
};

export const Default: StoryObj<typeof TaskCard> = {
  args: defaultArgs,
};

export const Selected: StoryObj<typeof TaskCard> = {
  args: { ...defaultArgs, selected: true },
};
```

This keeps stories resilient to new props: adding a prop with a default only requires updating `defaultArgs`, not every individual story.

Story ordering: group by subject (appearance → state → content variants → edge cases), then by ascending complexity within each group.

### Controls interactivity

In every story, changing a value in the controls panel must be reflected in the component's display. For controlled components that require local state in a render function, use `useArgs` from `storybook/preview-api` instead of `useState` — this keeps the controls panel and the component display in sync bidirectionally:

```ts
import { useArgs } from "storybook/preview-api";

const render: Story["render"] = (args) => {
  const [{ checked }, updateArgs] = useArgs<{ checked: boolean }>();
  return (
    <Checkbox
      {...args}
      checked={checked}
      onChange={(val) => { updateArgs({ checked: val }); args.onChange?.(val); }}
    />
  );
};
```

Never copy a control into `useState`: the control would stop updating the component.

## Styling

- Each component has a co-located `<Component>.module.css`, imported as `styles`. A visual variant (e.g. `flavor`) is its own class, not an inline condition.
- No inline `style` props in app code, except for a value computed at runtime (a depth-based indent, a context's colour). A fixed value goes in the module CSS. Stories and the token docs helpers in `src/styles/` are exempt.
- Mobile first: the base rules are the mobile layout, and `@media (width >= <N>px)` adds the wider layout. Stylelint enforces the range syntax; the order is the rule here. Mobile first is about the order of the CSS, not which design is preferred.
- Global CSS (`tokens.css`, `index.css`) is imported in both `src/main.tsx` and `.storybook/preview.ts`, so stories see the same tokens as the app. A token change updates its docs page in the same change: `src/styles/ColorStory.mdx` for colors, `src/styles/DesignTokens.mdx` for the rest.

## Code splitting

`React.lazy()` with `Suspense` for routes and heavy features, and for a modal or drawer only when it pulls in heavy dependencies. Never for small components or single SVG icons: the extra round trip costs more than the bundle saves.

## Design tokens

All visual values live in `apps/web/src/styles/tokens.css`, in three layers:

- **Layer 1 — palette** (`--tendril-*`): raw hexes. Hexes appear nowhere else in the codebase.
- **Layer 2 — semantic roles** (`--color-*`, `--space-*`, `--radius-*`, `--shadow-*`, `--control-height-*`, `--focus-ring*`, `--motion-*`): what a value *means*. Mode-aware — the light block, the `[data-theme='dark']` block and the `prefers-color-scheme` block must stay in parity (enforced by `src/styles/tokens.parity.test.ts`).
- **Layer 3 — component tokens** (`--<component>-*`): per-component knobs, one labelled group per component, in the same file.

**Rule: a `*.module.css` file references Layer 3 only.** Never `var(--color-*)` directly from a component; `src/styles/layer3.test.ts` checks this; the components it lists as not migrated yet are § 10.24. This is what allows one component's design to be adjusted without touching any other.

When building or restyling a component:

1. Add a Layer-3 group to `tokens.css` headed `/* <Component> — components/<Component> */`.
2. Give it one token per visual property the component paints: background, border, text color, radius, height, padding, shadow, own font size. Roughly 6–12 tokens. Internal `--space-*` gaps, font families and `--motion-*` values may be read from Layer 2 directly.
3. Every Layer-3 entry defaults to a Layer-2 role — `--fab-bg: var(--color-primary)`. A literal value means the component deliberately diverges, and it carries a comment saying why.
4. Do not add a dark-mode override for a Layer-3 token. Layer 3 sits outside the light/dark split; it inherits mode-awareness through the Layer-2 role it points at. If a component needs a value that differs by mode and no role provides it, add the role to Layer 2 (all three blocks) instead.
5. If a literal appears in two Layer-3 groups, promote it to a Layer-2 role and point both at it.
6. Never reference another component's Layer-3 token. Give the second component its own, even if it defaults to the same role.
7. Style `:focus-visible` explicitly — the browser default is never acceptable. Anything tappable is ≥44px, or is inside a group that is.
8. Add a `<ComponentTokens prefix="--<component>-" />` block to the component's Storybook docs page so the token list stays self-documenting.

Component-level design work follows `documentation/DESIGN-TOKENS-BY-COMPONENT.md`, which carries the per-component target values and migration order.

**Resolving a supplied design mock against existing tokens.** When implementing a design file (a screenshot or exported mock), prefer matching this codebase's already-established token usage over inferring a new one-off value from the mock — especially for color, where subtle shade differences between elements in a screenshot are easy to misread and mocks are not guaranteed to be internally consistent with each other or with what's already built. Don't assume a mock's apparent color choice is deliberate just because it's in the file; check it against how the same kind of element (a caption, a muted label, an accent) is already styled elsewhere in the app first, and flag the discrepancy rather than quietly picking a new value.
