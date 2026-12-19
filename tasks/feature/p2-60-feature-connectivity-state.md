## 60. Online and offline state (`connectivity-state`)

The client data store (§ 56) relies on TanStack's online detection: with `networkMode: "online"`, requests made while the browser is offline are paused and sent on reconnect (`documentation/techDesign/client-data-store/lld.md` § 4). But the user isn't told when the app goes offline or comes back, and some store behaviour depends on connectivity and is still a default, not a decision. A step toward § 15 (offline sync).

- [ ] Detect the change of state. `onlineManager` from `@tanstack/react-query` reports what the browser reports. Decide whether "online but the server is unreachable" (repeated network errors) also counts as offline
- [ ] Show the user an indication of the current state and of the change (offline, back online, changes waiting to be sent)
- [ ] Decide the store and services behaviour by state, including:
  - a failed background refetch of data already on screen (until this lands, it opens the failure dialog like any technical error, LLD § 12); avoid a dialog loop when the server is down, where each refresh fails again
  - mutations that fail with a network error after their retry: dialog and refresh, or pause and resend like an offline mutation
  - reads with nothing cached while offline (they stay in loading)
