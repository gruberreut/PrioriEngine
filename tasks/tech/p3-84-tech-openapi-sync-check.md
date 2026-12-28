## 84. Keep `openapi.yaml` in sync with the API automatically (`openapi-sync-check`)

`apps/api/AGENTS.md` § API Documentation tells the agent to update `apps/api/openapi.yaml` in the same commit as any endpoint change. That's a guide, and nothing enforces it. This section adds a sensor, so a mismatch fails deterministically instead of depending on the agent remembering. It takes over § 16's "Spec/route sync check" item. Publishing the docs is § 92.

**Blocked by:** § 97
Option b below is weighed against § 97's hand-written request validation, which comes first.

- [ ] Decide the approach, write a decision record for it (`AGENTS.md` § Decision Records) and update `documentation/ARCHITECTURE.md` § API Layer › Documentation, which today says the spec is kept in sync by hand. The alternatives to weigh:
  - **a. A sync test.** Compare the routes the server handles (method + path) with the paths and methods in `openapi.yaml`, and fail on any mismatch in either direction. The docs handler's own routes (`GET /docs`, `GET /openapi.yaml`) and the `OPTIONS` preflight in `server.ts` are excluded by name, since they aren't API endpoints. Today's router has no route list: `server.ts` tries each handler in `routes/*.ts`, and each matches paths itself. So this needs a declared route table that both dispatch and the test read, which changes how every handler is registered
  - **b. Generate the spec from request/response schemas** (e.g. zod), so the code is the single source and drift can't happen. A larger change. Weigh it against the request validation planned in § 97 (`POST /api/tasks` validation, and moving `routes/tasks.ts` and `routes/rank.ts` onto `lib/validation.ts`'s hand-written helpers) and in bugs § 10.13 and § 10.14, which validate `POST /api/tasks` and the rank body. Those come first, so choosing this means rewriting the hand-written request checks that exist by then as schemas; the business rules themselves don't change
  - **c. A "routes changed but `openapi.yaml` didn't" file check** with an opt-out line, like `.claude/hooks/check-tasks.sh`. Cheapest, but gives false positives on refactors that don't change the API, and doesn't catch a spec that was edited wrongly
- [ ] Implement the chosen approach, with a test that fails on a deliberately undocumented route and on a documented route that doesn't exist
- [ ] Run it in CI (`.github/workflows/pr-checks.yml`), in the `api` job or its own job. A new job must be added to the "main: PR checks required" ruleset, or a red check won't block the merge
- [ ] Optional: run it in a commit or push hook for fast feedback to the agent, only if it runs in a few seconds
- [ ] Once it's enforced, shorten "Keep the spec in sync" in `apps/api/AGENTS.md` § API Documentation to a pointer at the check
- [ ] Run the check in the workflow that publishes the API docs (§ 92) before it deploys, so only a spec that passed is published

**Verified by:** CI turns red on a throwaway branch that adds an undocumented route, and on one that documents a route the server doesn't handle.
