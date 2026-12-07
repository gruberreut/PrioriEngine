# Tasks

Work on this project is tracked in plain Markdown files rather than an issue tracker. In a team setting I'd use Jira; for a solo project worked on largely with an AI coding agent, these files are a better fit:

- **The agent reads and updates them directly.** No API, credentials or sync, and it follows the read order in `CLAUDE.md` to choose the next task.
- **Task changes go through the PR like the code.** A PR shows both the implementation and the task items it ticks off.
- **Section numbers (`§ N`) are stable.** Code comments, design docs and PRs can reference them.

The first four files hold active work, read in the order listed when choosing what to do next. Once every item in a section is checked, the section moves into its own file in [`done/`](done/), named by number, category and slug (e.g. `69-ai-process-pr-checks-ci.md`), with a `Type:` line recording which kind of work it was. Each fixed bug gets its own file there too (e.g. `10.8-bug-subtask-inheritance-in-rank.md`). The archive isn't read when choosing work. Sections and bugs archived before `done/` existed are still in `TASKS-DONE.md`; § 71 in `TASKS-AI-PROCESS.md` moves them into `done/` and makes active sections one file each too, so archiving becomes a `git mv`.

| File | Holds |
|---|---|
| [`TASKS-BUGS.md`](TASKS-BUGS.md) | Known bugs |
| [`TASKS-AI-PROCESS.md`](TASKS-AI-PROCESS.md) | How AI-assisted development is set up and enforced: agent rule files, hooks, skills, PR checks, templates, the task files' structure |
| [`TASKS-TECH.md`](TASKS-TECH.md) | Other technical work: refactors, tooling, infrastructure, docs |
| [`TASKS-FEATURES.md`](TASKS-FEATURES.md) | Features users can see |
| [`done/`](done/) | Archive: one file per completed section |
| [`TASKS-DONE.md`](TASKS-DONE.md) | Earlier archive, and fixed bugs |

The rules are in [`CLAUDE.md`](../CLAUDE.md) § Task Tracking; the reasoning behind them is in [`documentation/PROCESS.md`](../documentation/PROCESS.md) § Task tracking.
