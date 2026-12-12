## 83. Periodic harness review (`harness-review`) — low priority

Type: ai-process

Every agent slip adds a guide (a rule in a `CLAUDE.md` file, `AGENTS.md`, `guidelines/` or a skill) or a sensor (a lint rule, test, hook or CI check), and nothing removes them. The always-loaded guides cost context in every session, and stale or duplicated rules make the agent worse. A periodic review keeps the harness from only growing.

**Priority:** low. It was blocked by § 10.11, § 76, § 30 and § 38; the user had the skill built ahead of them (2026-12-12).

Related: § 72 makes the one-time cut of the always-loaded files and records the concise style; this review keeps them within budget afterwards. § 70's path check covers stale backticked paths; this review reuses it rather than repeating it.

**Word budget for the always-loaded files:** 1,500 words for the root `CLAUDE.md` and `AGENTS.md` together, counted with `wc -w`. They were at 2,569 on 2026-12-12 (2,412 + 157); § 72 brings them under budget, and until it's done the review reports the overage and points to § 72 instead of proposing its own cuts.

- [x] Skill `.claude/skills/harness-review/SKILL.md` (`/harness-review`). It lists recommended changes for the user to decide on, each with its file and lines, reason, effort, effect on the always-loaded context and a recommendation, and changes nothing itself. Its seven checks: size against the budget; every rule that could be an automatic check (balanced against keeping enough guidance to get it right the first time); rules the agent keeps breaking, from the PRs merged since the last run; duplicates and contradictions, memory included; project rules kept in memory; stale references (§ 70's script once it exists); one-off rules
- [x] Cadence: monthly, or after about 10 merged PRs, whichever comes first. Each review's PR adds one row to `.claude/skills/harness-review/context-size.md` (the date and the always-loaded word count after its changes), which gives the date of the last review and the trend. No other record is kept between runs; a lasting lesson goes into the skill's text. The PRs merged since are counted by merge date after that date, not by PR-number difference, since issue and unmerged PR numbers share the sequence
- [x] `/finish-pr`'s post-merge cleanup reads `context-size.md` and says when a review is due, so the cadence doesn't depend on remembering it
- [x] The first review's accepted recommendations are applied in a normal PR, with the rejected one listed with its reason (2026-12-12: eight applied, one rejected; always-loaded context 2,988 → 2,803 words). Later reviews follow the skill's step 5
- [x] Record the decision in `documentation/PROCESS.md` § Documentation, with the rejected alternatives: reviewing only when a problem shows (stale rules make the agent worse before anyone notices); a CI check on the word count alone (enforces size, not staleness or duplication); trimming a guide only when its sensor is added (covers only part of one of the seven checks); a scheduled cloud agent that opens the PRs itself (every rule change already goes through the user's approval, so a report is enough)

**Verified by:** the first `/harness-review` run produces a report, and at least one of its proposals is applied or explicitly rejected with a reason.
