## 64. Add a task from the current view (`contextual-add-task`)

While viewing a ranking slide, tapping the FAB opens task creation pre-filled from that slide's context and the current filters, so the new task shows up in the view the user came from. When a slide shows no tasks, the FAB is highlighted to point the user to it.

**Current state (confirmed by reading the code):** the FAB is mounted once in `apps/web/src/App.tsx` and always navigates to a plain `/tasks/new`. The current slide (`activeIndex`) and filters (`params`) are local state in `RankingPage`, so the FAB can't see them. `TaskCreationPage` already reads URL search params (`parentId`, `parentTitle`), and `TaskCreationForm` already takes `defaultContextId`; energy, duration and location are hard-coded (`medium` / `20` / `anywhere`) with no default props. The engine filters out tasks only on context and location; energy and available time only affect scoring (`packages/engine/src/ranker.ts`).

**Decided (per conversation):**
- The context of the current slide is pre-filled. The "All" slide has no context, so it pre-fills the filters only.
- Coming back to the ranking view after adding a task restores the slide and filters the user left from (today `RankingPage` unmounts and resets to the parameters slide with default filters, so the new task wouldn't be visible).

### 1. Define the user experience

- [ ] Decide which filters map to which task fields. Proposed: energy → `energyRequired`; available time is *not* used as `duration` (it's a budget, not the task's length); location needs a decision, since the form's default `anywhere` already appears in every view and pre-filling `home` narrows the task
- [ ] Decide whether the pre-filled values are shown as-is in the form or called out (e.g. an `InlineMessage` like the existing "Adding as subtask of …" notice)
- [ ] Decide the empty-slide FAB highlight: what it looks like, when it plays (once per slide visit vs. looping), whether `EmptyState`'s message also points to it, and the `prefers-reduced-motion` fallback
- [ ] Check the empty-slide highlight against § 35 (Onboarding), where a new user's contexts are all empty, so the two don't conflict
- [ ] Get the flow reviewed/approved before tech design starts

### 2. Tech design

- [ ] Write the HLD in `documentation/techDesign/contextual-add-task/hld.md`: how the current slide's context, filters and empty state reach the FAB in `AppShell` (proposed: query params on `/tasks/new`, e.g. `?context=…&energy=…&location=…`, matching the existing `parentId` pattern), and where the ranking view's slide and filters are kept so they survive navigation (URL vs. the § 56 client store)
- [ ] Write the LLD and get it approved before implementation
- [ ] Write a decision record (`AGENTS.md` § Decision Records) if the design makes a decision that needs one (e.g. where view state lives)

### 3. Implementation

- [ ] Steps to be listed once the LLD is approved
