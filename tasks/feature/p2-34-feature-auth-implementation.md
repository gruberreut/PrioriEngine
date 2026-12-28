## 34. Authentication (`auth-implementation`)

**Blocked by:** § 54
§ 54 extracts the provisioning that signup will call. It implements the deferred "User provisioning" design (§7, archived — `documentation/techDesign/user-provisioning/lld.md`), written ahead of auth specifically so the provisioning shape would already be settled once this starts.

No auth approach (self-rolled sessions vs. a third-party provider, e.g. Auth0/Clerk/Supabase Auth) has been chosen yet. Per `AGENTS.md`'s "smallest footprint" guidance, this is a real trade-off to raise explicitly rather than default into: a third-party provider is far less code but adds an external dependency and cost; self-rolled keeps the footprint small but is more to build and secure correctly.

- [ ] Decide the auth approach (provider vs. self-rolled) — raise the trade-off with the user before starting
- [ ] Implement sign-up / sign-in / session handling per the chosen approach
- [ ] Wire `provisionDefaultContexts` (§7, implemented in § 54) into the new-user path so every real signup gets its default contexts, same as `seed.ts`'s dev-user path
- [ ] Replace the loading gate's placeholder auth step (§19) with the real check
- [ ] Write a decision record (`AGENTS.md` § Decision Records) for the auth approach chosen and why
- [ ] `POST /api/tasks/:id/split`, `POST /api/tasks/:id/snooze` and `PUT /api/tasks/:id` look a task up by id alone, so they'd act on another user's task. Add the user to each lookup, so it's a 404 (as `DELETE` does since § 10.17), with real-DB tests. Must be done before there's more than one user
