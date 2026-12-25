## 67. `RankingPage` tests (`ranking-page-tests`)

**Blocked by:** § 76
§ 76 comes first because what it finds is filed as bugs, and bugs come before technical work.

`RankingPage` has no tests, so its slide logic is checked only by hand. That includes the version check that drops stale rank responses, rebuilding the slides when the context list changes, and reloading the slide on screen after a rebuild (added at the § 56 PR review). § 30 rewrites much of this page, so these tests should exist first, to show what stays the same.

- [ ] Add `RankingPage.test.tsx` (jsdom, with a fresh `QueryClient` and `fetch` stubbed, like `data/contexts.test.tsx`). Cover: one slide per context after "All", in creation order, each tinted by its position; swiping to a slide loads it once; a params change makes in-flight responses stale and reloads the slide on screen; a change to the context list rebuilds the slides, drops in-flight responses and reloads the slide on screen; a failed rank shows the error state
- [ ] Do this before § 30 changes `RankingPage`
