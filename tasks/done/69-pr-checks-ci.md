## 69. PR checks in CI (`pr-checks-ci`) — high priority

Type: ai-process

Lint is enforced only by a Claude Code hook (`.claude/hooks/check-web-lint.sh`), and tests and typechecks aren't enforced anywhere, so whether checks run depends on which tool made the commit. A GitHub Actions workflow runs them on every PR to `main`. Local hooks stay as fast feedback; CI becomes the source of truth.

Related: § 38 (deployment, which stays separate), § 57 in `TASKS-DONE.md` (the existing Storybook workflow, `.github/workflows/storybook-pages.yml`: Node 24, `actions/checkout@v7`, `actions/setup-node@v7`), § 63 in `TASKS-DONE.md` (the API typecheck script CI will run), § 10.7 in `TASKS-DONE.md` (why the lint hook exists), § 36 (the naming check could run in CI once built).

- [x] Confirm the Node version with the user, add it as `.nvmrc`, and point both workflows' `actions/setup-node` at it with `node-version-file`. Decided: Node 26, the current Active LTS (24 is in maintenance, and 25, which the user ran, is end-of-life); keeping it current is § 74
- [x] Confirm the Postgres major version with the user for the service container. Decided: 16, matching the user's machine; § 74 moves local and CI to a newer major together
- [x] Add `.github/workflows/pr-checks.yml`, triggered by `pull_request` to `main`, with `permissions: contents: read`, `ubuntu-latest` runners only (never larger runners) and no paid services. One job per package, with unique names, since required checks are matched by name:
  - [x] `engine`: `npm run typecheck`, `npm test`
  - [x] `api`: `npm run typecheck -w @priori/api`, `npm test -w @priori/api`, against a `postgres` service container with a `pg_isready` health check, and `TEST_DATABASE_URL` pointing at it
  - [x] `web`: `npm run lint -w @priori/web`, `npm run build -w @priori/web`, `npm test -w @priori/web`
  - [x] Each job uses `actions/setup-node` with `cache: npm`, then `npm ci`. Only `actions/*` actions, pinned to a version
- [x] Build it on a branch with a draft PR and iterate until green. Fix each failure that came from something the user's machine provides implicitly (a database, env vars, uncommitted files) explicitly, and list the ones from the agent's first draft in the PR's "How AI was used". Green on the first run (PR #25), with nothing machine-specific to fix. Red check: a throwaway commit with a failing engine test turned only `engine` red (PR #25, run 47550932161), and was then dropped with a force-push
- [x] Decide with the user whether the checks become required on `main` (a ruleset or branch protection rule), and whether admins can bypass them. Record the decision in `documentation/PROCESS.md`. Decided: a ruleset, "main: PR checks required", requiring a PR and the three checks, with no bypass and "up to date" off. It replaced the redundant "protect main branch" ruleset, which was deleted
- [x] `documentation/PROCESS.md`: a new entry for CI, recording that it's free only while the repo stays public (standard GitHub-hosted runners are free for public repos), and why only `actions/*` actions are used (a third-party action runs with access to the repo). In § Hooks, mark the "no CI planned" reasoning in the web lint entry as superseded, without deleting it
- [x] Update `CLAUDE.md` § Commands and `apps/web/CLAUDE.md` § Lint must pass to say CI runs these checks

**Verified by:** the draft PR shows one green check per job (`engine`, `api`, `web`), and a deliberately broken lint or test on a throwaway commit turns the matching check red. That commit is reverted or dropped before merge, so it never reaches `main`.
