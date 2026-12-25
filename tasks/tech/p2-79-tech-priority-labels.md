## 79. One shared set of priority labels (`priority-labels`)

A small change. Found by an external review of the § 56 / § 69 work. `TaskCreationPage.tsx` defines its own `PRIORITY_LABELS` map (and a `CreatedTaskRow` component) in the page file, and `PriorityPicker`'s `OPTIONS` repeat the same five labels (Urgent, Soon, Medium, Later, Ongoing for 1, 3, 6, 8, 10).

- [ ] Move the labels to one shared place both import (labels are display terms, which `apps/web/AGENTS.md` § Layers keeps out of `domain/`, so a UI utility in `features/tasks/` fits), and use it in `PriorityPicker` and `TaskCreationPage`
- [ ] Move `CreatedTaskRow` out of the page file into its own component with a story, or record why it stays (`apps/web/AGENTS.md` § Component Implementation Policy: a page doesn't mix in presentational components)
- [ ] `npm run lint -w @priori/web` and `npm test -w @priori/web` pass
