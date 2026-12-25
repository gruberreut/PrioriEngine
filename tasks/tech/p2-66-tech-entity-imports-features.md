## 66. `TaskCard` imports from `features/` (`entity-imports-features`)

`src/entity/TaskCard/TaskCard.tsx` imports `ScoreBreakdown` and `LocationIcon` from `src/features/ranking/`. An entity component is shared across features, so it shouldn't depend on one feature's folder (`apps/web/AGENTS.md` § Web frontend layout). Found while adding the layer lint rules in § 56; that's why the `entity/` rule doesn't block `features/` imports yet.

- [ ] Move `ScoreBreakdown` and `LocationIcon` (with their stories, tests and `location.ts`) to `src/entity/` or `src/components/`, whichever fits each, and update their story titles
- [ ] Add `features/` to the `entity/` block in `apps/web/eslint.config.js` § Layer rules (the `components/` block already has it)
