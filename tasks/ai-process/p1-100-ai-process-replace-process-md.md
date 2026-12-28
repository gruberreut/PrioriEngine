## 100. Replace `PROCESS.md` with decision records (`replace-process-md`)

`documentation/PROCESS.md` holds the reasons behind the process rules: 44 entries and about 9,400 words, partly history of decisions that were later superseded. § 88 freezes it, so new process decisions are Architecture Decision Records (ADRs). This section moves what still matters and deletes the file, instead of waiting for each entry to be touched: some never would be, and the planned skill for setting up new projects needs the current reasons without this project's history.

**Blocked by:** § 88
§ 88 creates the folders, template, checks and rules the ADRs follow.

- [ ] Sort every entry by § 88's test into: becomes an ADR, merged with related entries into one ADR, or dropped and left in git history. Show the user the full list and get it approved before writing any ADR
- [ ] Write the approved ADRs, one per current decision, without the superseded steps that led to it. A decision that binds one part goes in that part's `decisions/`
- [ ] Point every reference to `PROCESS.md` outside `tasks/done/` at the ADR or rule that replaces it. `git grep -n "PROCESS.md" -- ':!tasks/done'` lists them
- [ ] Look at the PRs merged since § 88: did each decision that passes its test get an ADR, and did the user confirm it? If not, decide on a stronger prompt with the user
- [ ] Delete `documentation/PROCESS.md`, and remove the note about old process decisions from the rules and the index

**Verified by:** each entry on the approved list has its ADR or is marked as dropped, `git grep` finds no live reference to `PROCESS.md`, and the doc-path check passes.
