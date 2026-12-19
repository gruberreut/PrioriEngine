## 81. Show when a suggested task isn't the length the user chose (`duration-match-indicator`)

Split from bug § 10.9 (`done/10.9-bug-ranking-duration-groups.md`) at the user's request. When there aren't enough tasks of exactly the chosen length, the ranking pads its results with shorter, then longer, tasks. Each result already says which group it's in; the user should be able to see it, so they know a task is a different length than they asked for.

**Was blocked by:** § 10.9 (fixed, `done/10.9-bug-ranking-duration-groups.md`): each result's score breakdown carries `durationMatch` (`exact`, `shorter`, `longer`). The explain view's `ScoreBreakdown` already shows it as text; this section is the marker on the task card itself.

- [ ] Design how the ranking page shows a shorter or longer task (e.g. a marker on `TaskCard`), and get it approved
- [ ] Read the group in `rankingService.ts` and show it
- [ ] Storybook stories for each group
