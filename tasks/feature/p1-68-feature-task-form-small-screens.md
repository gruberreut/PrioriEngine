## 68. Task form fits small phones (`task-form-small-screens`)

Found by the user in Storybook during § 56.

At 320×568, `TaskCreationForm` overflows horizontally: the priority field does, and so do the Add and Cancel buttons in the new-context row. The overflow starts in `PriorityPicker` (`src/features/tasks/PriorityPicker/`, which uses `SplitGroup`). The fix isn't decided yet.

- [ ] Find the cause in `PriorityPicker` at 320px wide, and whether it also pushes the new-context row out (the form growing to the picker's width) or that row overflows on its own
- [ ] Decide the small-screen layout for the priority field and the new-context row, and fix it mobile-first (base rules for the smallest screen, `@media (width >= N)` for wider ones)
- [ ] `TaskCreationForm` and `PriorityPicker` show no horizontal overflow at 320×568 in Storybook, and their stories include a 320px viewport so it stays checked
