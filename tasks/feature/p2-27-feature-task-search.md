## 27. Task search (`task-search`)

Add the ability to search tasks. MVP scope is search by label (task title text match); a later pass extends this to more complex parameters (context, priority, energy, duration, location, status, date range, combined/multi-field criteria).

### MVP: search by label

- [ ] Decide where the search entry point lives (e.g. a search input on `TasksPage`) and whether it searches the currently-loaded task list client-side, or issues a server query — consider `§26`'s growth concern (the task list won't always be fully loaded client-side once completed/archived tasks are excluded by default) when deciding
- [ ] If server-side: add a `?q=` (or similarly named) param to `GET /api/tasks` doing a case-insensitive substring/partial match against `title`; update `queryTasks` and `apps/api/openapi.yaml`
- [ ] Decide match behavior against the task tree: does matching a child task also surface its ancestor chain (so the result reads in project context, similar to `TaskCard`'s `ancestors` breadcrumb), or is it a flat list of matches?
- [ ] Write real-DB integration test(s) for the search query if server-side (per `apps/api/AGENTS.md`'s API testing strategy, since it's a new query pattern) — or client-side unit tests if implemented as a local filter
- [ ] Write a decision record (`AGENTS.md` § Decision Records) for the MVP approach taken, if it needs one (client-side filter vs. server query) and why

### Later: search by additional parameters

- [ ] Design the filter model once the MVP ships and real usage patterns are known — candidate fields: `context`, `priority`, `energyRequired`, `duration` (range), `location`, `status`, `dueDate` (range)
- [ ] Decide whether this reuses/extends the label search's query mechanism (e.g. combinable query params) or is a separate structured filter UI
- [ ] Revisit whether pagination becomes necessary at this point, per `§26`'s dataset-growth concern
