## 65. API response shape: review what the backend hands to the frontend (`api-response-shape`)

Found during § 56. The routes send database rows as they are: `select()` and `.returning()` with no column list, passed straight to `json(res, …)`. So every column reaches the client. For contexts that includes `userId` and `createdAt`, which the web app never reads; `userId` is always the caller's own id. The task routes do the same with `tasksTable`. No recorded decision is behind it; the `Context` schema in `openapi.yaml` documents the fields as they come out. On the web side, `toContextItem` (`apps/web/src/services/contextService.ts`) picks the fields the client uses, so the cache holds one shape whatever the server sends.

The goal is a decision that defines how every entity, including future ones, is handed from the backend to the frontend.

**Possible benefits of tightening** (a public shape per entity, sent on purpose):
- The response is a deliberate contract. A new column (an internal flag, an audit field) never reaches clients by accident, and `openapi.yaml` describes exactly what's sent.
- Client-side pick-the-fields mappers such as `toContextItem` could become redundant: if the API guarantees the shape, `services/` can return the response as is.
- Smaller responses, and nothing a client could start depending on by mistake (e.g. `userId`).
- Server-only fields stay on the server, which matters more once authentication (§ 34) and more than one user arrive.

**Possible disadvantages:**
- One more piece of code per entity on the server (a column list or a mapper) to keep in step with the schema and `openapi.yaml`.
- A field the client later needs has to be added to the public shape on purpose, not just read.
- Removing `userId` or `createdAt` changes the documented contract, so every client, the API tests and the spec change together.
- Dropping the client mapper means the cache shape depends on the server keeping its promise. Keeping it costs little and guards against a server change, so whether it goes is part of the decision, not automatic.

**Discussions, one per entity.** Each looks at which fields reach the client today, which a client needs, the benefits and disadvantages above for that entity, and what the web side does with the response:
- [ ] Contexts: `GET /api/contexts`, `POST /api/contexts` (201 and the 200 retry), and the `name_taken` 409 body that carries a row. Includes whether `toContextItem` stays
- [ ] Tasks: every `/api/tasks` response, including computed fields such as `hasChildren`
- [ ] Rank results: `/api/rank`, whose tasks come through the engine and carry engine fields (e.g. `task.contexts`, explanations), and `inProgressTask` (overlaps § 30's switch to context ids)
- [ ] Errors: the error body shape (`{ error, code?, ...extra }`, LLD § 1) and which errors may carry a row
- [ ] Any endpoint added before this is picked up (there is no users endpoint today; § 34 and § 54 may add one)

**Outcome:**
- [ ] Write the decisions and the implementation steps in `documentation/techDesign/api-response-shape/hld.md`, linked from this section, and get it approved. It covers the rule for every entity (how a public shape is defined, where it lives in `apps/api/src/`, how `openapi.yaml` follows it), the decision per entity, and whether client mappers stay
- [ ] Write a decision record (`AGENTS.md` § Decision Records): what was decided, why, and the alternatives rejected
- [ ] Write the rule for future entities into the best-practice docs, so a new entity follows it without rereading this section: the response contract next to the create contract in `apps/web/guidelines/STORE_BEST_PRACTICES.md` § 8, a hard rule in `apps/api/AGENTS.md` (e.g. "a route never sends a database row as it is"), and the guide's § 12 "Adding an entity" checklist
- [ ] Implementation, as the HLD's steps set out: the routes, `openapi.yaml` in the same commit, real-DB tests that a response carries exactly the public fields, and removing client mappers if the HLD decides they go
