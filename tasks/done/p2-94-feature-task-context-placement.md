## 94. Show a task's context as its first breadcrumb (`task-context-placement`)

Raised by the user while reviewing § 10.12. `TaskCard`, also used by `TaskDetailPage`, lists the context in the details line, between energy and due date. The user thinks of a context as a directory that contains the task, so it belongs with the task's location in the hierarchy, not with its attributes.

Decided: the context is the first breadcrumb ("**Garden** › Home projects"), in semibold to set it apart from the projects after it. A line of its own above the breadcrumbs was rejected, because it makes cards taller. Every task has a context (§ 10.23 enforces it). An inherited context looks the same as the task's own. Hiding the context on its own slide stays in § 47.

- [x] Move the context in `TaskCard` from the details line to the first breadcrumb, and check every screen that shows the card, including the rows of `TaskTreeItem`
- [x] Update the stories and tests
- [x] Review in Storybook — approved
