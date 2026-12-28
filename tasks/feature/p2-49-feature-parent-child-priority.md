## 49. Parent and child task priorities (`parent-child-priority`)

Came up while designing AI task input (`documentation/techDesign/ai-task-input/hld.md`). Subtasks within a project or subproject can differ in urgency, so priority is **not** inherited from the parent the way context, location, energy and due date will be: every task keeps its own priority. What's not yet specified is how a parent's priority and its children's priorities relate.

Current state: the engine ranks only leaf tasks (parents are excluded as `non_leaf`), but `normalizer.ts` still inherits `priority` from ancestors when a task has none, and `POST /api/tasks/:id/split` copies the original's priority onto the new parent and sibling.

User's model (2026-12-07, recorded in `documentation/ARCHITECTURE.md` § Deadlines in projects): a whole project can be priority 1, so its subtasks share its deadline by default; or a project is priority 2 or more and one or more time-sensitive subtasks are priority 1 with their own deadline. So a child may be more urgent than its parent. Use this as the starting point for the items below.

- [ ] Specify what a parent's priority means when only leaves are ranked: e.g. no effect, a tie-breaker, or a weight/cap applied to its children's scores
- [x] Specify the default priority for a new subtask when the user doesn't state one. Decided (user, 2026-12-19): the parent's priority, as a starting value the user can change. It's stored on the subtask and not inherited, so changing the parent later doesn't affect it. Exception: under an Ongoing (priority 10) parent it's the form's normal default, because a priority-10 task can't be ranked until recurrence is stored (§ 51)
- [ ] Build it in the task form, for a parent selected on the Add tasks page and for "Add subtask" on the detail page. Do it after § 10.12, which has the page load the parent by id, so the link needs no priority param
- [ ] Decide whether a child may outrank its parent, and whether changing a parent's priority should offer to adjust its children
- [ ] Update the engine (`normalizer.ts` priority inheritance) and the split endpoint to match
- [ ] Write a decision record (`AGENTS.md` § Decision Records)
