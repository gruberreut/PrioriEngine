# Tasks

Work on this project is tracked in plain Markdown files rather than an issue tracker. In a team setting I'd use Jira; for a solo project worked on largely with an AI coding agent, these files are a better fit:

- **The agent reads and updates them directly.** No API, credentials or sync, and it runs a script that lists what's ready to start.
- **Task changes go through the PR like the code.** A PR shows both the implementation and the task items it ticks off.
- **Section numbers (`§ N`) are stable.** Code comments, design docs and PRs can reference them.

Each task section is one file, in the directory of its category. The file name holds its priority, number, category and topic: `p1-76-tech-verify-data-store-app.md` is a high-priority (`p1`) technical task, § 76.

| Directory, in the order work is chosen | Holds |
|---|---|
| `bug/` | Known bugs, numbered `10.N` |
| `ai-process/` | How AI-assisted development is set up and enforced: agent rule files, hooks, skills, PR checks, templates, the task system |
| `tech/` | Other technical work: refactors, tooling, infrastructure, docs |
| `feature/` | Features users can see |
| [`done/`](done/) | Finished tasks, not read when choosing work |

[`TASKS-DONE.md`](TASKS-DONE.md) is an older archive that nothing is added to.

**What's next?** `node scripts/tasks/task-index.mjs` prints the tasks to choose from, with their open items and what blocks them; `--all` prints every open task.

- **Change a priority:** rename the file (`git mv`), e.g. `p2-…` to `p1-…`.
- **Make a task wait:** add a line `**Blocked by:** § N`, or `**Not before:** YYYY-MM-DD`.
- **Add a task:** create a file, with its number from `scripts/tasks/next-task-number.sh section` (or `bug`).
- **Finish a task:** tick its items and `git mv` the file into `done/`.

The rules are in [`CLAUDE.md`](../CLAUDE.md) § Task Tracking; the reasoning behind them is in [`documentation/PROCESS.md`](../documentation/PROCESS.md) § Task tracking.
