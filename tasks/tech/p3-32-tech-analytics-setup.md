## 32. Analytics and error tracking setup (`analytics-setup`) — deferred, low priority

Not needed while the app has a single dev user and no production
deployment. Once production deployment is under consideration, add a way
to track usage events and errors (e.g. a client-side analytics/error-
tracking SDK, or a lightweight self-hosted event log) so real usage
patterns and failures are visible instead of only discoverable by manual
testing.

- [ ] Decide on a provider/approach once this becomes relevant (a hosted product analytics tool, a self-hosted event log, or piggybacking on whatever error-tracking service is chosen for the backend) — no research done yet, intentionally deferred
- [ ] Once §31 (general failed-backend-call handling) exists, wire it to also emit an error event through this mechanism, so failures are visible in aggregate and not just shown to the one user who hit them

**Trigger:** production deployment is actually being planned, or the "single dev user" assumption elsewhere in the task files stops holding.
