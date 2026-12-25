## 15. Offline sync (`offline-sync`) — placeholder

**Blocked by:** § 60
§ 60 shows the user the online and offline state and settles the store's behaviour by connectivity, which offline sync builds on.

Deferred. Will cover: Dexie.js in `apps/web`; local IndexedDB schema mirroring the server schema; client-side UUID generation so the same id is used locally and in Postgres; a sync loop that drains `syncStatus: "pending"` writes to the API on the `online` event. Failed or offline mutations from the client data store (§ 56) move to an outbox here: actions queued in order, retried, and idempotent by client id. Until then, the store (`documentation/techDesign/client-data-store/lld.md` § 4 and § 6) pauses mutations made offline and sends them on reconnect, but they live only in memory and are lost on a reload, and so is the map of contexts merged after `name_taken`. Ranking results are computed on the server and never shown stale, so the ranking page doesn't work offline. This section decides how ranking works offline. § 60 (online and offline state) comes first: it shows the user the state and settles the store's behaviour by connectivity.
