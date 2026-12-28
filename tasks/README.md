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
- **Add a task:** copy [`documentation/templates/task-section.md`](../documentation/templates/task-section.md), with its number from `scripts/tasks/next-task-number.sh section` (or `bug`).
- **Finish a task:** tick its items and `git mv` the file into `done/`.

How work is chosen and kept consistent is in [`AGENTS.md`](../AGENTS.md) § Task Tracking; the reasoning behind the rules is in [`documentation/PROCESS.md`](../documentation/PROCESS.md) § Task tracking, and newer decisions are in [`documentation/decisions/`](../documentation/decisions/).

## Rules

CI (`scripts/tasks/check-tasks-consistency.mjs`) checks the names, headings, "Blocked by" lines, numbers and archiving below.

**Categories.** `ai-process` is how the agent and the user work in this repo: agent rule files (`AGENTS.md` and the `CLAUDE.md` files), hooks, skills, PR checks, doc and task templates, and the task system itself. Product infrastructure (deployment, analytics, app tooling) is `tech`. `tech` is work whose goal is not a change users can see, and that isn't AI process. `feature` is a behaviour users see; a large feature keeps its technical subtasks, unless a technical part blocks other work or is needed by more than one feature, and then it becomes its own `tech` section that the feature is blocked by.

**File format.** The name is `p<1|2|3>-<N>-<category>-<slug>.md`, and the first line is the heading: ``## N. Title (`slug`)``, or `### 10.N Title` for a bug.

- **Priority** is only in the file name: p1 high, p2 normal, p3 low or deferred. It ranks a section within its category.
- **Order:** a section that must wait for others has a line `**Blocked by:** § N, § M`, with the explanation on the next line.
- **Dates:** a recurring check is a p1 section per run, with a line `**Not before:** YYYY-MM-DD`. Its last item creates the section for the next run.
- **Numbers** are never reused. Take the next one from `scripts/tasks/next-task-number.sh section` or `bug`.

**References** are the number alone (`§ N`), never the file. To find the file: `git ls-files tasks | grep -E '/(p[1-3]-)?<N>-'`; if there's none, it's in `tasks/TASKS-DONE.md`. A subsection (`§ 24.8`) is inside its section's file, so look up the number before the dot; only bugs (`10.N`) have their own file.

**Archiving.** Once every item in a section is ticked, `git mv` its file into `tasks/done/`, name unchanged, in the same PR.
