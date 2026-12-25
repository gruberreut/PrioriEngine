## 61. Maintenance mode (`maintenance-mode`)

**Blocked by:** § 60
Maintenance mode reuses § 60's online and offline indication and its behaviour by state.

Related to § 60 (online and offline state), but separate. While the server is in maintenance, the app behaves much as it does offline. The difference is that the state is started on purpose (by whoever runs the server) rather than imposed by the network. Builds on § 60's indication and its by-state store behaviour.

- [ ] Decide how maintenance is started and how the client learns about it (e.g. a status the API returns, such as 503 with a `code`, or a status endpoint), and whether it's announced ahead of time
- [ ] Decide what the user sees, and whether changes made during maintenance are queued and sent afterwards, as offline changes are (§ 60, § 15)
- [ ] Make sure maintenance responses aren't treated as technical errors that open the failure dialog (`documentation/techDesign/client-data-store/lld.md` § 3)
