## 55. Subtasks can inherit energy and location (`inherit-energy-location`)

Came up while designing AI task input (`documentation/techDesign/ai-task-input/hld.md`), but it's a change to the task model that the manual form needs too.

A project can contain tasks with different energy levels and locations, so each subtask can have its own value. When a subtask's value is left empty, it inherits the nearest ancestor's. Today that isn't possible: `tasks.energy_required` and `tasks.location` are `NOT NULL`, and the manual form always sets both, so every subtask stores its own value and changing a parent never reaches its children. (Context and due date can already be empty, and inherit when ranked since bug § 10.8 was fixed.)

Scope: energy and location only. Duration and priority stay per task and are never inherited (priority: § 49). There's no field-editing endpoint yet (`PUT /api/tasks/:id` only changes status), so editing an existing task to "same as parent" is out of scope until one exists.

**Was blocked by:** § 10.8 (fixed): the ranking now leaves an empty due date or context out of the engine input so it inherits. Energy and location need the same treatment in `routes/rank.ts` once they're nullable.

- [ ] DB migration: `tasks.energy_required` and `tasks.location` nullable; drop the `'anywhere'` column default. Existing rows keep their values (no back-fill to `null`)
- [ ] `POST /api/tasks`: subtasks may send `null` for energy and location to inherit; a top-level task always gets a concrete value (defaults from the API when omitted). Real-DB tests; update `openapi.yaml`
- [ ] Ranking: extend the § 10.8 test so a subtask with empty energy and location is ranked with its parent's values
- [ ] Web: `types/task.ts` makes `energyRequired` and `location` nullable; the API sends the inherited energy and location in their own fields, as decided for `inheritedDueDate` in § 10.12, because most pages don't load the ancestors (`toTaskResponses` in the API, `domain/tasks.ts` in the web); every display (`TaskCard`, `TaskTreeItem`, `TaskCreationPage`'s created-task rows, `RankingPage`) shows the resolved value
- [ ] Decide how the manual form offers inheritance for a subtask (e.g. a "Same as parent" option on the energy and location pickers, selected by default when a parent is chosen), and implement it
- [ ] Decide whether `POST /api/tasks/:id/split` should leave the new child's energy and location to inherit instead of copying them
- [ ] Deleting a task and keeping its subtasks gives them the due date and context they inherited (§ 10.17, § 10.12). Add energy and location to the same list (`ownOrInheritedValues` in `apps/api/src/db/queries.ts`), with real-DB tests
- [ ] Write a decision record (`AGENTS.md` § Decision Records) for the inheritance rule (context, location, energy and due date inherited when empty; priority and duration never)
