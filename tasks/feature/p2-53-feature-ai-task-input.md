## 53. AI task input (`ai-task-input`)

HLD: `documentation/techDesign/ai-task-input/hld.md`. **Has an HLD: its LLD must be written and approved before implementation starts.** Describe tasks in free text on `/tasks/new`, review an editable draft tree (questions inline, fixed restructure actions), and confirm to create everything in one transaction.

**Blocked by:** § 34 (Auth), § 52 (AI integration), § 55 (energy and location inheritance), and the results design for draft presentation. Related: § 49, § 50 (interim priority handling ships here), § 51 (recurrence is flagged, not parsed).

- [ ] Results design for draft presentation (extend `TaskCard` or compose it in a review page), coordinated with § 47
- [ ] Write the LLD, `documentation/techDesign/ai-task-input/lld.md` (API signatures, data objects, DB table structures, UI components), using the results design, and get it approved. Implementation starts only after approval
- [ ] DB migration: add `tasks.priority_source`
- [ ] `POST /api/tasks` accepts `prioritySource`; `POST /api/tasks/batch` (one transaction, new contexts, parent-first, `tempId` resolution, `null` for inherited fields as in § 55); real-DB tests; `openapi.yaml`
- [ ] Shared query for open parent tasks with ancestor paths
- [ ] Shared default priority and duration constant used by the manual form and drafting (values from § 50)
- [ ] `src/ai/taskDrafting.ts` and `src/ai/draftResolution.ts`; `POST /api/ai/task-drafts`, `PATCH /api/ai/task-drafts/:eventId/outcome`; `openapi.yaml`
- [ ] Evaluation set (see the HLD's Testing section), including injection cases
- [ ] Web: `AiTaskInput`, `DraftReview`, `DraftActionBar`, `draftTree.ts`; `TaskCreationPage` gating states; Storybook stories
