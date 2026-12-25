## 75. Web types and imports follow the layers (`web-types-layers`)

Found while adding `apps/web/AGENTS.md` § Shared types in PR #23. Two gaps remain after it.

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
