## 54. User provisioning: extract `provisionDefaultContexts` (`user-provisioning-impl`)

LLD: `documentation/techDesign/user-provisioning/lld.md`. The plan was written and archived under § 7 (`TASKS-DONE.md`), but never implemented: `seed.ts` still inlines the default-context insert, and `provisionDefaultContexts` doesn't exist. Per the design's Verification section, the extraction can land on its own ahead of auth. § 34 then wires it into the signup path.

- [ ] Add `apps/api/src/db/provisioning.ts` with `DEFAULT_CONTEXTS` and `provisionDefaultContexts(db, userId)`. Insert the default contexts in their list order in one statement, as `seed.ts` does, so their `creation_order` follows that order (§ 10.11)
- [ ] Make `seed.ts` a thin caller: insert the user, check the row came back, call `provisionDefaultContexts`
- [ ] Real-DB tests in `apps/api/test/db/provisioning.test.ts`: a fresh user gets all four default contexts; calling it twice doesn't duplicate rows; another user's contexts are untouched
- [ ] Manual check: `npm run db:seed` on a clean DB gives the same result as today
- [ ] Check the design's Approach snippet against the current `contexts` columns (`slide_index` was added in § 14 and dropped in § 10.11, `creation_order` is assigned by Postgres)
