## 42. Context lifecycle: rename and archive (`context-lifecycle`)

**Current state (confirmed by reading the code):** `apps/api/src/routes/contexts.ts` only implements `GET`/`POST /api/contexts` — there is no rename or delete endpoint, and no frontend surface to manage an existing context at all. The only client-side context-creation path is the inline "new context" flow inside `TaskCreationForm`.

**Decided rules (per conversation):**
- A context can be renamed at any time, regardless of what tasks it has — renaming only changes `contexts.name`, which doesn't affect any task's `context_id` reference, so there's no integrity concern.
- A context can only be **removed** when it has no `pending`/`in_progress` tasks attached (leaf or parent — any row with that `context_id`). If it has any non-completed task, the user can rename it but not remove it.
- "Removed" is a soft archive, not a SQL `DELETE`: the context row stays, gaining an `archived` flag. This keeps completed tasks' `context_id` valid (they stay attached to their real context for history/review) and avoids needing `ON DELETE SET NULL`/cascade behavior. An archived context is excluded from `GET /api/contexts`'s default response, so it drops out of the ranking carousel's context slides and the "new task" context picker.
- A context with zero tasks of any kind is trivially eligible for archive under the same "no pending/in_progress" rule — no separate empty-vs-completed-only case needed.

Not scoped yet beyond the rules above — this task starts with UX definition, then a tech design pass, before any implementation begins (same shape as §35).

### 1. Define the user experience

- [ ] Decide where context management (rename, archive) lives in the UI — a new dedicated screen listing all contexts, a panel inside `TasksPage`, or somewhere else
- [ ] Decide the rename flow (inline edit vs. a form/dialog) and the archive flow (one tap vs. a confirmation step, and what the confirmation says when it's disabled/explains why archiving is blocked)
- [ ] Decide how a blocked archive attempt is communicated (a context with pending/in_progress tasks) — disabled action with an explanation, vs. an attempt-then-error
- [ ] Decide whether an archived context is recoverable (unarchive) or one-way for now — deferred, not decided
- [ ] Decide what happens when the user archives their last context. A user must always have at least one, because every task needs a context (§ 10.23) and the task form doesn't handle a user with none. Choose between blocking the archive and telling the user why, or archiving it and creating a default "All" context in its place, which brings its own questions: its name and color, and whether it can be renamed or archived itself. The implementation items below then get a real-DB test for the chosen behavior
- [ ] Creating a context with an archived context's name is handled in § 58 (low priority, after this section)
- [ ] Get the flow reviewed/approved before tech design starts

### 2. Tech design

- [ ] Decide the component/page structure for the approved flow
- [x] Confirm whether context tints need any interaction with archiving — no: since § 10.11 a context's tint comes from its position in the list (creation order), so when an archived context leaves the list, the contexts after it move up and change color. The user accepted this (`ARCHITECTURE.md` § Context theming)
- [ ] Write a decision record (`AGENTS.md` § Decision Records) for archiving instead of deleting, and why (completed tasks keep a valid `context_id`)

### 3. Implementation

- [ ] Add an `archived` (boolean, default `false`) column to the `contexts` table; generate a migration
- [ ] `PUT /api/contexts/:id` — rename: update `name`, no restriction based on task status
- [ ] `DELETE /api/contexts/:id` (or a dedicated `/archive` action — pick one consistent with how `routes/tasks.ts` models similar lifecycle actions) — checks for any `pending`/`in_progress` task with that `context_id`; 409 if found, otherwise sets `archived = true` (never a real row delete)
- [ ] `GET /api/contexts` excludes `archived` contexts by default
- [ ] Update `openapi.yaml` for the new/changed endpoints
- [ ] Real-DB integration tests: rename succeeds regardless of task status; archive succeeds when all tasks are completed or there are none; archive is rejected (409) when a pending/in_progress task exists; an archived context's completed tasks keep their `context_id` and still resolve correctly; `GET /api/contexts` omits archived contexts
- [ ] Frontend: build the UI surface decided above, wire it to the new endpoints. Rename and archive go through the § 56 client store as mutations that update the cached contexts in place, with no refetch, like create (`documentation/techDesign/client-data-store/hld.md`)
- [ ] Update `contextService.ts` with `renameContext`/`archiveContext` (or equivalent) client functions
