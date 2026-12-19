## 80. A subtask's deadline can't be later than its project's (`subtask-deadline-limit`)

From the user's model in `documentation/ARCHITECTURE.md` § Deadlines in projects: a subtask without a due date uses its project's, and one with its own due date may only set an earlier one. Nothing checks this today.

- [ ] Decide what "project" means for the limit: the nearest ancestor with a due date, or every ancestor (they're the same if each level already obeys the limit)
- [ ] Decide what happens when a project's due date moves earlier than a subtask's own: reject the change, pull the subtask's date in, or warn
- [ ] `POST /api/tasks` rejects a subtask due date later than its project's (real-DB tests; update `openapi.yaml`), and the same check applies wherever a due date can later be edited
- [ ] The manual form stops the user picking a later date for a subtask (`PriorityPicker`'s date input)
- [ ] Decide what the manual form shows for a priority-1 subtask whose project has a due date. Since § 10.13 it starts from tomorrow and submits that as the subtask's own date, so the project's deadline isn't inherited unless the user picks it
- [ ] Record the decision in `documentation/ARCHITECTURE.md` § Deadlines in projects
