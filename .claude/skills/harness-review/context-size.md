# Initial context size

The words loaded into every session (`wc -w`): the root `CLAUDE.md` + `AGENTS.md` (budget 1,500 together) + the project memory index `MEMORY.md`. The descriptions of the repo's skills load too; they have their own column, outside the total. Each harness review's PR adds one row, measured after its changes, with its PR number in "After" (e.g. `review PR #31`). The first row is marked `baseline`: measured before any review. A change outside a review that cuts the files a lot may add a row too, named for its task (e.g. `§ 72 cut`); it doesn't count as a review. `/harness-review` reads it for the trend and the date of the last review; `/finish-pr` reads the date to say when a review is due.

| Date | After | `CLAUDE.md` | `AGENTS.md` | `MEMORY.md` | Total | Skill descriptions |
|---|---|---|---|---|---|---|
| 2026-12-12 | baseline | 2,412 | 157 | 419 | 2,988 | – |
| 2026-12-12 | review PR #32 | 2,401 | 158 | 244 | 2,803 | – |
| 2026-12-13 | review PR #39 | 2,358 | 158 | 191 | 2,707 | – |
| 2026-12-19 | review PR #52 | 2,190 | 158 | 204 | 2,552 | – |
| 2026-12-25 | § 72 cut | 99 | 810 | 204 | 1,113 | – |
| 2026-12-27 | review PR #63 | 65 | 934 | 23 | 1,022 | 183 |
