## 16. OpenAPI documentation maintenance (`openapi-maintenance`)

**Blocked by:** § 38

Each item waits for its own trigger below; per `CLAUDE.md`'s "smallest footprint" guidance, don't do any of them preemptively. The gate and CORS items' trigger is now met by the planned deployment, and § 37 and § 38 track them.

The spec/route sync check and publishing the docs outside the running server moved to § 84, which the user decided to do without waiting for their triggers.

- [ ] **Gate or remove `/docs` and `/openapi.yaml`** — currently unauthenticated, which is fine while everything is localhost-only.
  **Trigger:** `apps/api` is deployed anywhere reachable outside localhost.
- [ ] **Revisit CORS** — `Access-Control-Allow-Origin` is hardcoded to `http://localhost:5173` in `lib/http.ts`.
  **Trigger:** same as above — any real deployment, or a second frontend origin.
- [ ] **Bump `swagger-ui-dist`** — pinned to `^5.32.14` in `apps/api/package.json`. Not tied to a project milestone; routine dependency maintenance whenever convenient.
