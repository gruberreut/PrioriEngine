## 82. Draw attention to priority-1 tasks in the ranking (`priority-one-highlight`)

Came up while fixing bug § 10.9 (`done/10.9-bug-ranking-duration-groups.md`). Priority 1 means a hard due date. Since § 10.9, priority-1 tasks follow the duration groups like any other task (`documentation/ARCHITECTURE.md` § Stage 3 — Ranker), so one isn't guaranteed a place in the results; when it is shown, the user should notice it among the others.

- [ ] Design how a priority-1 task stands out on the ranking page (e.g. a `TaskCard` treatment showing the due date), and get it approved. Coordinate with § 81, which marks tasks of a different length on the same card
- [ ] Implement it, with Storybook stories
- [ ] Revisit whether priority-1 tasks should stay subject to the duration groups, once the display is in use
