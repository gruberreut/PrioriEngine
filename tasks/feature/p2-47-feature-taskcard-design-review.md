## 47. `TaskCard` design review (`taskcard-design-review`)

`TaskCard` predates both the design-token migration and the `Card` primitive (§24) — it still reads `--color-*`/`--radius-*` Layer-2 roles directly rather than through its own Layer-3 group, and whether it should eventually move onto `Card` or stay a separate, pre-migration component was left as an open question when `Card` was built. Also folds in two display issues, since a design review is exactly where they'd get resolved:
- The context badge is redundant when a card is already shown on a context-specific carousel slide (e.g. "Learning") — it should only appear on the "All" slide.
- Energy is shown as plain text ("medium energy") in the meta line, unlike every other energy display in the app, which uses `EnergyIcon`.

- [ ] Decide: migrate `TaskCard` onto the `Card` primitive, or keep it separate and give it its own Layer-3 token group
- [ ] Resolve the context-badge-on-context-slide redundancy. The context is the first breadcrumb (§ 94)
- [ ] Replace the "medium energy" text with `EnergyIcon`
- [ ] Review in Storybook — approved
