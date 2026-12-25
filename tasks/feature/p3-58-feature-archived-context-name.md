## 58. New context with an archived context's name (`archived-context-name`)

**Blocked by:** § 42
§ 42 adds archiving; until then no context can be archived, so the clash can't happen.

The `(user_id, name)` unique constraint on `contexts` includes archived rows, but the client's duplicate check (`isContextNameTaken`, `documentation/techDesign/client-data-store/lld.md` § 7) only sees non-archived contexts, because `GET /api/contexts` excludes archived ones. So creating a context with an archived context's name passes the client check, gets `name_taken` from the server, and is merged into the archived context (LLD § 6), which the user can't see.

- [ ] Decide the behaviour: allow the name again (the unique constraint excludes archived rows), unarchive the matching context, or tell the user the name belongs to an archived context
- [ ] Implement it in the API (real-DB tests, `openapi.yaml`) and in `data/contexts.ts`
