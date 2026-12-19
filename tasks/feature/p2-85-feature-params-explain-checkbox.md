## 85. Remove the score breakdown checkbox from the parameters page (`params-explain-checkbox`)

The "Show score breakdown" checkbox at the bottom of `ParamsForm` (the `explain` param) is a temporary development aid, not something users need. It's also what makes the parameters page scroll: with the greeting moved into the top area of `RankingPage`, the rest of the page fits without it.

- [ ] Decide whether the score breakdown goes away entirely or moves somewhere for development only (e.g. a dev-only setting), and get it approved. The explain view's `ScoreBreakdown` is currently the only place a result's `durationMatch` shows, until § 81 adds a marker on the card
- [ ] Remove the checkbox from `ParamsForm`, and update `RankParams`, its stories and any tests that use `explain`
- [ ] Check that the parameters page no longer scrolls, on a small phone screen too
