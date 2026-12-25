## 40. In-app feedback link (`feedback-link`)

**Depends on:** §37's feedback-loop item — the form needs to be published before this points anywhere real (it can stay titled "Priori" until §41 picks a real name — see §37). It isn't a "Blocked by" line, because § 37 lists this section as one of its own items: if the form isn't published yet, publish it first.

Decided: testers reach the "Priori Beta Feedback" Google Form through a button inside the app, not a manually-sent link (see §37).

`NavBar.tsx` currently renders exactly two items (`Rank`, `Tasks`) from a `destinations` array, each an internal `NavLink`, centered with no other slot (the theme-toggle slot was removed in §22.4 — `justify-content: center`, nothing pushed to either side). A feedback link is an external, new-tab action, not a route — it doesn't fit the `destinations` array's internal-navigation shape as-is.

- [ ] Decide placement: a third, differently-styled entry in the `NavBar` (opens externally instead of routing) vs. a small separate icon button elsewhere vs. deferring to a future Settings screen (§23, not built, so not viable now)
- [ ] Decide the trigger's look — icon-only vs. icon+label — using the existing `Icon`/`Button` primitives (§24.1) rather than new one-off markup
- [ ] Opens the form URL in a new tab (`target="_blank" rel="noopener noreferrer"`); decide whether the URL is hardcoded in the component or pulled from env config (relevant once §38's environment-config work exists, in case the form URL differs per environment/cohort)
- [ ] Point it at the published form URL (post §37's "publish" item), not the current draft edit link
- [ ] Add Storybook coverage for the new entry point per `apps/web/AGENTS.md`'s Storybook requirement
- [ ] Review in Storybook — **approved**
