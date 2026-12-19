## 93. Add a foreign key on `tasks.parent_id` (`task-parent-foreign-key`)

Decided (user), following § 10.18. `tasks` has foreign keys for its user and context but not for its parent. `POST /api/tasks` checks the parent, but a parent deleted at the same moment, or a bug in the delete or split code, can still leave a subtask whose parent doesn't exist, and the ranking then leaves it out without an exclusion record. With the key, the database refuses the write instead. It doesn't check that the parent belongs to the same user, so the API's own check stays.

- [ ] Add a self-reference on `parentId` in `apps/api/src/db/schema.ts`, with no action on delete: `DELETE /api/tasks/:id` already reparents or deletes the subtasks, and a cascade would hide a mistake there. Generate the migration
- [ ] Before it's applied, check each database for tasks whose parent doesn't exist, because they make the migration fail (none in the dev database on 2026-12-19)
- [ ] Real-DB tests: the database refuses a task with an unknown parent; deleting a project with either `childAction`, and splitting a task, still work. Fix fixtures that insert a subtask before its parent
- [ ] A parent deleted between the API's check and the insert returns the same 400 `invalid_parent`, not a generic error
- [ ] Update the `tasks` table description in `documentation/ARCHITECTURE.md`, which says the foreign key isn't added yet
