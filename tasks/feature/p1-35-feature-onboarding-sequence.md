## 35. Onboarding sequence (`onboarding-sequence`)

**Blocked by:** § 34
Onboarding is the first thing a newly-authenticated user sees, so it needs a real signup/session to hook into.

A first-run sequence that explains what TempAppName is for and walks a new user through its initial setup/first actions. Not scoped yet — this task starts with UX definition, then a tech design pass, before any implementation begins.

### 1. Define the user experience

- [ ] Decide what the onboarding sequence needs to communicate (app purpose, how ranking/context/energy/time inputs work) and in what order
- [ ] Decide the screen-by-screen flow and content — how many steps, what each shows, and how a user exits/skips
- [ ] Decide whether onboarding also drives first real setup (e.g. creating initial contexts/tasks) or is purely explanatory, deferring setup to normal app use
- [ ] Get the flow reviewed/approved before tech design starts

### 2. Tech design

- [ ] Decide where onboarding hooks into the app — a step in the loading gate (§19) vs. a dedicated route reached right after signup
- [ ] Decide how "has completed onboarding" is tracked and persisted (a user-record flag vs. local storage) so it only shows once per user
- [ ] Decide the component/page structure for the approved flow
- [ ] Write a decision record (`AGENTS.md` § Decision Records) for the approach
