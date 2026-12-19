## 50. Priority signal quality (`priority-signal`) — high priority

Filed out of order, right after § 48, because it's high priority; the section number doesn't reflect that. Came up while designing AI task input (`documentation/techDesign/ai-task-input/hld.md`).

The ranking is only as good as its inputs, and priority is its main lever. If new tasks always get a middle default, users have little reason to set priority, and ranking ends up driven mostly by energy and duration fit. This touches the core of the product. Making things worse, the ranker doesn't use due dates at all: its urgency term is days since `priorityUpdatedAt`, so a task due tomorrow scores the same as one with no deadline.

Interim in the AI task input design: the AI infers priority from cues in the text and relative to the user's existing tasks, records where the value came from, and the review screen shows priority as a one-tap control. This section decides the long-term approach.

- [ ] Record each task's priority source (`stated | inferred | default`) so tasks with no real priority signal can be found
- [ ] Add due-date proximity to the ranking score, and decide how it combines with priority and urgency aging
- [ ] Decide how the AI infers priority: explicit cues (urgent, ASAP, someday), deadlines, consequences, people waiting, and placement relative to the user's existing tasks
- [ ] Explore comparative prioritisation ("is X more important than Y?") as a quick triage for tasks still on a default priority, and when to prompt for it
- [ ] Decide the default priority and duration used when nothing is stated or inferred, as one source of truth for the form, AI drafts and the engine fallback (today: form 3 / 20 min, engine 5 / 30 min, `resolveTask.ts` 30 min)
- [ ] Coordinate with § 49 (parent and child priorities)
- [ ] Record the decisions in `documentation/ARCHITECTURE.md`
