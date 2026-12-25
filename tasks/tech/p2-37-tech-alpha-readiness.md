## 37. Alpha Readiness — Friends & Family Deploy (`alpha-readiness`)

**Blocked by:** § 34, § 36, § 38, § 39, § 97
This section is a dashboard, so it closes last. Its own items can be done earlier, e.g. publishing the form for § 40.

Collects everything blocking, or worth doing before, inviting friends and family to a live Alpha. This is a dashboard cross-referencing other sections, not a separate source of truth — check a line here once its target section/item is actually done there.

**Must resolve — existing work:**
- [x] §10 Known Bugs — every item closed (§10.1 duplicate context option, §10.3 Carousel dot lag, and §10.5 "Priori" on the loading screen are all resolved, see `TASKS-DONE.md` § 10)
- [ ] §34 Auth — friends/family need individual accounts and separated data, not the single dev user
- [ ] §36 (+ §10.5) Naming consistency lint — clean before external eyes see it

**Should do — existing deferred work whose trigger just got met by "we're deploying":**
- [ ] §16's "Gate or remove `/docs` and `/openapi.yaml`" bullet — its stated trigger ("`apps/api` is deployed anywhere reachable outside localhost") is now met
- [ ] §16's "Revisit CORS" bullet (`Access-Control-Allow-Origin` hardcoded to `http://localhost:5173` in `lib/http.ts`) — same trigger
- [ ] §32 Analytics and error tracking — its trigger ("production deployment is actually being planned") is now met; at minimum decide the lightweight version so testers' failures are visible somewhere instead of only discoverable by asking them

**Nice to have, not blocking:**
- [ ] §35 Onboarding sequence — good first impression for people who've never seen the app, but the app is usable without it
- [ ] §18 App design review — worth a pass if time allows
- [ ] §31 General failed-backend-call handling — real testers will hit real failures; today only `TasksPage` has bespoke handling

**New work — see §38, §39:**
- [ ] §38 Deployment & production readiness
- [ ] §39 Alpha access control

**Feedback loop (already in progress):**
- [ ] Publish the "Priori Beta Feedback" Google Form (currently a draft) — leave its title/questions saying "Priori" for now rather than relabeling to the "TempAppName" placeholder; rename once for real once §41 lands with an actual name, instead of twice
- [ ] §40 In-app feedback link — decided: testers reach the form via a button in the app, not a manually-sent link

**Worth deciding, not yet scoped as its own task:**
- [ ] Minimal privacy/data notice for testers — informal is probably fine for friends & family, but worth deciding explicitly rather than skipping silently, since real (if informal) personal task data will be stored
- [ ] Backup/durability expectations for the production DB, now that it holds real user data instead of only seed/dev data
