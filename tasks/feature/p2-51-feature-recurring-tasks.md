## 51. Recurring tasks (`recurring-tasks`)

Came up while designing AI task input (`documentation/techDesign/ai-task-input/hld.md`). Until this lands, AI input creates a recurring request ("water plants every Sunday") as a one-off task, and the review card notes that repeats aren't supported yet.

Current state: the engine reads `recurrence` (`RawTask`, `NormalizedTask`) and requires it for priority 10 (`normalizer.ts`), but nothing stores it: there's no `recurrence` column in `tasks`, and neither the API nor the manual form accepts it. § 13 also treats priority 10 as "ongoing" (a parent that keeps gaining children), which isn't the same as a task that repeats on a schedule.

- [ ] Decide what recurrence means: a task that repeats on a schedule, an ongoing parent (the § 13 sense), or both as separate concepts, and whether priority 10 should keep requiring it
- [ ] Choose a storage format (e.g. an RRULE subset vs a small custom shape) and what happens on completion (next occurrence created, or the same task reset with a new due date)
- [ ] Add the `recurrence` column and accept it in the task API and `openapi.yaml`
- [ ] Replace the substring matching in `recurrenceWindowHours` (`ranker.ts`) with the chosen format. Today it matches "day", "week" or "month" anywhere in the text, so "Sunday" counts as daily and "biweekly" as weekly, and "daily" (no "day" in it) only gets 24 hours through the default. Found during § 10.9
- [ ] If priority 10 keeps requiring recurrence, `POST /api/tasks` rejects it without one (400 with a `code`, as § 10.13 did for priority 1's due date). Today such a task is saved and never ranked
- [ ] Add recurrence to the manual task form
- [ ] Have AI task input parse recurrence instead of flagging it
- [ ] Write a decision record (`AGENTS.md` § Decision Records) for each decision that needs one
