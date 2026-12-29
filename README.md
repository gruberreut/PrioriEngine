# PrioriEngine

A full-stack TypeScript app that picks what to do with your free time, based on how much time and energy you have. It's also where I work out how to set up a codebase so that coding agents produce consistent, reviewable work.

**[Browse the live component library (Storybook)](https://gruberreut.github.io/PrioriEngine/)**: every UI component, its variants, and light and dark themes, rebuilt when a merge to `main` changes the web app.

**Status:** in active development since April 2026. The engine, API and web app run locally; it isn't deployed yet. The product name is undecided, so it's just called 'the app' here; some internal docs still use a placeholder.

## The problem it solves

Most of our time and energy goes to things we have to do. When there's finally a free moment for something of your own, you're often too drained to decide what, so you end up scrolling.

1. **Capture** an idea in seconds: a book to read, a skill to practise, a project to start. Only a title and a context are required.
2. **Say how you are:** how much time and energy you have right now.
3. **Pick one** from a very short list that fits (three by default).

## What's in the repo

| Path | What it is | Built with |
|---|---|---|
| `packages/engine` | Deterministic ranking library and CLI that can explain every score | TypeScript, Vitest |
| `apps/api` | HTTP API, described in OpenAPI | Node.js, PostgreSQL, Drizzle |
| `apps/web` | Themed, mobile-first web UI and its component library | React, Vite, TanStack Query, CSS Modules, Storybook |

The web app never imports the engine: it talks to the API, and ranking happens on the server. The full picture is in [`documentation/ARCHITECTURE.md`](documentation/ARCHITECTURE.md).

## Working with coding agents

I build this with Claude Code. I approve each plan before any code is written, and I review and merge every pull request. The rest of the setup exists so the same mistake doesn't reach me twice.

- **Architecture rules are enforced by tooling.** Lint rules keep shared UI components away from the data layer and keep domain logic free of React, so a wrong import fails before Claude Code can commit it. ([Why, and what lint can't catch](apps/web/decisions/0003-lint-which-layer-may-import-which.md))
- **Feedback becomes a guard.** A correction turns into an automatic check where that's cheap, and a written guide where it isn't. ([The skill that does this](.claude/skills/learn-from-feedback/SKILL.md))
- **Instructions are split by area and kept short.** Each part has its own agent guide, and the rules loaded into every session have a 1,500-word budget that I [track over time](.claude/skills/harness-review/context-size.md).
- **Checks run at three points:** Claude Code hooks before it commits, hooks before it pushes, and five CI jobs on every pull request.
- **Design comes before code.** Larger features start with a high-level and a low-level design. ([Example: adding AI features](documentation/techDesign/ai-integration/hld.md))
- **Decisions keep their reasons,** including the alternatives I rejected. ([Example: every change goes through a PR](documentation/decisions/0002-every-change-goes-through-a-pr.md))
- **Pull requests say how AI was used:** what it got right, what I corrected, and what each correction led to. ([Merged PRs](https://github.com/gruberreut/PrioriEngine/pulls?q=is%3Apr+is%3Amerged))

## Try it

You need Node 26. The engine runs on its own, with no database:

```bash
npm ci
npm run rank -w @priori/engine -- --context learning --available-time 20 --energy medium
```

```
1. Practice Spanish
2. Watch 20 minutes of Spanish TV
3. Review previous Spanish class mistakes
```

Add `--explain` to see how each task scored and why others were filtered out.

<details>
<summary>All CLI options</summary>

| Option | Meaning |
|---|---|
| `--available-time <minutes>` | Time you have (default 30) |
| `--energy <low\|medium\|high>` | Energy you have (default medium) |
| `--context <name>` | Only tasks in this context |
| `--location <home\|in-person\|anywhere>` | Filter by location |
| `--limit <n>` | Number of tasks to return (default 3) |
| `--tasks <absolute path>` | Your own task file (default: the sample data) |
| `--last-completed-project <id>` | Give the next tasks in that project a bonus |
| `--now <iso-date>` | Fix the current time, for reproducible results |

</details>

To run the web app and API, set up PostgreSQL as described in [`apps/api/README.md`](apps/api/README.md), then:

```bash
npm run dev                        # web app on http://localhost:5173
npm run storybook -w @priori/web   # component library, no database needed
```

## How ranking works

Only tasks without subtasks are ranked. Tasks that don't match your context or location are filtered out first. The rest are ordered by how well they fit your time: exact matches, then shorter tasks, then longer ones, because getting more than you have time for is worse than getting less.

Within the same duration, a score decides. It combines priority, how long the task has been waiting, energy fit, and a bonus for continuing the project you just worked on (only in the CLI for now), minus a penalty for tasks suggested recently (in the app, ones you snoozed).

## Tests

```bash
npm run test:coverage        # engine
npm test -w @priori/web      # web app and components
npm test -w @priori/api      # API, against a real PostgreSQL test database
```

CI fails if the engine drops below 100% line coverage or 95% branch coverage.

## About me

I'm Reut Gruber, a senior frontend engineer working on frontend platforms, architecture and developer experience. I'm looking for a senior or staff frontend platform role, fully remote from France (EU citizen).

[LinkedIn](https://www.linkedin.com/in/reutg/) · [gruber.reut@gmail.com](mailto:gruber.reut@gmail.com)
