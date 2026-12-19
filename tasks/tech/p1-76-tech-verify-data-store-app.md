## 76. Verify the client data store in the running app (`verify-data-store-app`) — high priority

Filed out of order, before § 74, because it's high priority; found by an external review of the § 56 / § 69 work. PRs #22 and #23 (the client data store, § 56) both say they weren't tried in the running app, so the store has been checked only by tests. Run each check below by hand in `npm run dev`, write the result next to it, and file anything wrong as a bug in `TASKS-BUGS.md`.

- [ ] The ranking page loads, and the contexts appear on both the ranking page and the Add tasks page
- [ ] Add a context, then a task inside that new context: both appear everywhere they should
- [ ] A duplicate context name: typed in the form, and taken on the server only (created from another tab)
- [ ] Network offline in DevTools during a create: the create pauses (TanStack's default `networkMode: "online"`), shows no dialog, and is sent when the network comes back
- [ ] A request that fails during a create (block the request in DevTools, or stop the API): the failure dialog appears, and OK refreshes
- [ ] Create 10+ contexts: the tints keep cycling through all eight in creation order (§ 10.11), and the parameters page and "All" stay untinted, on the page background (§ 10.15)

Related: § 77 (Playwright) automates the first journeys.
