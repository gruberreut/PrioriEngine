## 31. General failed-backend-call handling (`backend-error-handling`)

**Blocked by:** § 30
A page that still calls `services/` directly isn't covered by the store's failure dialog until § 30 moves its data into the store.

Prompted by `TasksPage`'s optimistic delete (§29): rather
than build a bespoke "something went wrong, click OK to refresh" flow per
page/action, the app needs one general mechanism for handling a backend call
that fails (whether following an optimistic update or any other unexpected
failure) — notify the user once, in one consistent way, and refresh the
current page's data afterward.

The § 56 client store changed this section's premise: pages no longer each own their fetch and register a way to refresh it. "Refresh the current page's data" means refetching the store's active queries, and the dialog opens for any store call that fails unexpectedly. A page that still calls `services/` directly isn't covered until its data moves into the store (§ 30).

- [x] Design where this mechanism lives. **Decided (user, in `documentation/techDesign/client-data-store/hld.md` § Failure path):** one `ConfirmDialog` with a single OK button, mounted once at the app root. The § 56 data layer opens it when a mutation fails unexpectedly. Built before § 56 moves contexts into the store. Rejected: each page rendering its own dialog until this section lands
- [x] Decide the notification UX. **Decided (user):** show the user an error message, and refresh the page after they confirm it (the current `TasksPage` MVP behaviour). This is the failure path for § 56's optimistic store updates. Rejected: a dismissible toast that refreshes in the background
- [x] Decide what "refresh the current page" means generically. **Decided (user, same HLD):** refetch the active queries in the § 56 store, so pages don't register their own refetch functions. It's a data refetch, not a page reload, so form input survives
- [x] Build it: the root-mounted failure dialog and the way the § 56 data layer opens it, with tests and a Storybook story (Depends on § 59: React test setup). Designed in § 56's LLD, `documentation/techDesign/client-data-store/lld.md` § 3 (decided, user), with no LLD of its own. Built as `DataStoreContainer` and a presentational `FailureDialog` (story under `Atomic/Dialogs/`)
- [ ] Migrate `TasksPage`'s failed-delete handling onto this mechanism: drop its own "Something went wrong" dialog, so a failed delete opens the central one. The central dialog opens only for calls that go through the store, so this comes with task delete moving into `data/tasks.ts` (Depends on § 30)
- [x] Update `ARCHITECTURE.md` recording the decision (§ Frontend, "Failed backend calls")
