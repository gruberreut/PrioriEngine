## 19. Loading sequence / loading page (`app-loading-gate`)

Currently the app renders straight into its routes on mount — there's no single point where cross-cutting startup concerns (auth, authorization, blocking-state checks) can run before the rest of the app appears. Build a generic bootstrap mechanism for that, independent of what the individual steps end up being (those are separate tasks — see 20).

- [x] Create a `LoadingPage` / bootstrap gate component that runs on app mount, wraps the router, and renders before any route
- [x] Design the gate as an ordered sequence of async steps; each step can pass through, redirect, or block until resolved. **Sequential-by-default is a deliberate choice, not an oversight** (discussed in conversation): the known steps (auth → authz → in-progress check) each depend on the previous one's outcome, so nothing here is actually safe to parallelize today. If a future step turns out to be genuinely independent, treat that as its own enhancement to the runner rather than assuming strict sequencing still holds — flagged with a matching comment in `LoadingGate.tsx` so it isn't forgotten. Implemented as `GateStep = () => Promise<"continue" | { redirect: string }>`, an ordered `GATE_STEPS` array, and `runGateSteps` looping until a step redirects; superseded an earlier "defer this, not worth the complexity yet" note in `ARCHITECTURE.md` once the actual shape turned out to be three small functions and a loop
- [x] Add a placeholder authentication step (no-op today; ties into section 7's deferred "User provisioning" design work), just to give the sequence the right shape for when auth exists
- [x] Add a placeholder authorization step (no-op today), same reasoning
- [x] Show a loading state while steps are in flight
- [x] Update `ARCHITECTURE.md` documenting the gate as the app's bootstrap sequence
- [ ] Replace `LoadingScreen`'s placeholder visual design (enlarged `Tendril` icon + wordmark on a plain background) with a considered design once the app's visual language for this screen is decided
