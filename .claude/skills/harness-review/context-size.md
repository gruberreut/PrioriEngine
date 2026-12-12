# Initial context size

The words loaded into every session (`wc -w`): the root `CLAUDE.md` + `AGENTS.md` (budget 1,500 together) + the project memory index `MEMORY.md`. Each harness review's PR adds one row, measured after its changes. `/harness-review` reads it for the trend and the date of the last review; `/finish-pr` reads the date to say when a review is due.

| Date | After | `CLAUDE.md` | `AGENTS.md` | `MEMORY.md` | Total |
|---|---|---|---|---|---|
| 2026-12-12 | Starting point, before the first review | 2,412 | 157 | 396 | 2,965 |
