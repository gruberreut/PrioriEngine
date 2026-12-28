## 39. Alpha access control (`alpha-access-control`)

**Blocked by:** § 34
This decides how auth is gated for the alpha, not whether auth exists.

Once auth exists, decide whether the Alpha is open signup or invite-only. An unlisted-but-public signup page is easy to build but means anyone who finds the URL can create an account and see the same unfinished app; friends-and-family testing usually wants a tighter gate.

- [ ] Decide the access model: invite codes, an allowlist of email addresses, or accept open signup on an unlisted URL
- [ ] If gated: implement the chosen mechanism (e.g. an `invited_emails` table checked at signup, or a shared invite code)
- [ ] Decide what a tester sees if they're not invited (a clear "alpha access only" message, not a generic error)
- [ ] Write a decision record (`AGENTS.md` § Decision Records)
