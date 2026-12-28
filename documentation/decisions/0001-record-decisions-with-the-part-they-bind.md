# 0001. Record each decision in its own file, with the part it binds

Status: Accepted

Date: 2026-12-28

Affects: engine, api, web, process

Enforced by: `scripts/decisions/check-decisions.mjs` in CI, for the format only

**Summary:** Each significant decision is one short numbered file, in the `decisions/` folder of the part it binds or in the shared one.

## Context

Decisions and their reasons were spread across `documentation/ARCHITECTURE.md`, `documentation/PROCESS.md` (44 entries, about 9,400 words) and the design docs. Checking one decision meant searching a long file, the same decision could appear in several places, and superseded ones were edited inside long sections. Without the reason at hand, an agent can undo a deliberate choice.

Each part of the system is also moving towards standing on its own, with its own agent guide, guidelines and architecture page.

## Decision

- **One file per decision**, following `documentation/templates/decision-record.md`. A decision lives in one record, and other documents link to it.
- **Place:** `decisions/` in the part it binds. A decision about several parts, or about how we work, goes in `documentation/decisions/` and names the areas it affects.
- **One number sequence** across all the folders, so a number names one file, and moving a record keeps its number.
- **The index is printed on demand** by `scripts/decisions/decision-index.mjs`. For one area, it lists that part's records and the shared ones that affect it.
- **What gets a record:** a decision with a real alternative, which someone without the reason could undo or build against at a real cost. A decision that matters to one feature stays in its design doc.
- **A changed decision gets a new record.** The old one only gets a new status.

`ARCHITECTURE.md` describes the system as it is. The rules themselves stay in `AGENTS.md`, the skills and the guidelines.

## Consequences

- An agent reads only the records for its area, and each part keeps its own reasons if it's ever split out.
- Smaller process changes are explained only in their commit message, so fewer reasons are written down than before.
- Nothing forces an agent to run the index or to write a record. The area guides, `guidelines/FINISHING_A_BRANCH.md` and `/harness-review` prompt for it. If records are still missing or weak, reconsider a skill or a hook.
- Until the older decisions are moved (§ 99, § 100), there are two places to look. The index says so.

## Alternatives rejected

- **One folder for every record:** a single place to look, but it would have to be split up once the parts stand on their own.
- **A committed index file:** easier to browse on GitHub, but every new record changes it, so open PRs would conflict in it.
- **Keeping `PROCESS.md` for process decisions:** the rules are already in the files that agents load, so nothing is left in it once the reasons move.
- **Loading the reasons into every session**, or moving the rules out to sit with their reasons: agents need the rules all the time, but the reasons only when a rule or design is about to change.
- **A skill for writing records:** its description would load in every session, and it could be skipped like any other step.
