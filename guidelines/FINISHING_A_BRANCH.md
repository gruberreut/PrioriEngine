# Finishing a branch

What the agent does when the work on a branch is done, from the last task-file update to an open PR. The steps go in this order; refer to one by its name. Approvals follow `AGENTS.md` § Execution Approval Policy: a commit's approval also covers the push and the PR when `/code-review` has no meaningful findings. A finding is meaningful when it leads to a change on the branch, or when you disagree with it.

## Task files

Update the task files for the completed work, archiving finished ones, as a commit on the branch (`AGENTS.md` § Task Tracking).

## Feedback

Go through the user's messages since the branch started and list each piece of feedback on the work, as `.claude/skills/learn-from-feedback/SKILL.md` defines it. Run that skill now for any that hasn't been through it. Then show the user a table with one row each: the feedback, its principle, the existing rule or check you found (or "none"), and the guard or outcome. Say so if there was no feedback. Commit the guards and task items this step added before going on, once the user approves them.

## Decision records

Check that each decision the user confirmed for the branch has its record (`AGENTS.md` § Decision Records). If the branch made one that passes the test there but was never confirmed, tell the user and ask. Commit a missing record before going on, once the user approves it.

## Review

Run `/code-review <level>` on the branch, choosing the level by what a missed problem could cost. Tell the user the level and why before running it. If the branch fits several, use the highest:

- `low`: nothing changes behaviour (task files, docs, wording).
- `medium`, the default: anything that runs or that agents follow (components, scripts, CI, hooks, `AGENTS.md`, guidelines, skills).
- `high`: a mistake would be costly or hard to notice (migrations, login and permissions, secrets, deleting data, ranking logic, the client data store).
- `xhigh`, `max` and `ultra`: only when the user asks.

If the review has meaningful findings, fix them in the working tree without committing, show the user the findings, the fixes and any you disagree with, and commit once they approve. Run it again on the new commit if that commit does more than fix the findings.

## Running app

If the branch changes `apps/web`, or API behaviour the UI shows, try it in the running app (the `/run` skill or Claude in Chrome). Otherwise, or if the app can't be run, the PR says "no" and why. Storybook review stays the user's.

- **Server:** port 3001 must be free first (`lsof -i :3001`). The web server always calls the API there, so another checkout's API would answer instead of this branch's. If it's taken by a server you didn't start, ask the user to stop it.
- **Data:** use a throwaway database, not the user's `priori_dev`. `createdb priori_app_check`, then run `npm run db:migrate -w @priori/api`, `npm run db:seed -w @priori/api` and `npm run dev`, each with `DATABASE_URL=postgresql://localhost/priori_app_check`.
- **Flows:** go through each changed flow at 360px and 1280px wide. Confirm the width with `window.innerWidth`: a desktop browser window may not go as narrow as 360px, and then needs device emulation or a narrow iframe.
- **Problems:** handle one like a finding in the Review step. After any later change to the UI or the API, go through the flows it affects again.
- **Afterwards:** tell the user what you checked, with screenshots where the layout changed. Stop the servers you started and `dropdb priori_app_check`.

## Divergence

`git fetch origin`, then check divergence in both directions: `git log HEAD..origin/main` (remote commits the branch lacks) and `git log origin/main..HEAD` (exactly the commits the PR will carry). Stop and ask the user if the branch carries a commit they didn't approve for it, or if the new commits on `main` change the same files.

## Push

Check that `git status --short` is empty, so nothing the PR describes is left uncommitted. Push the branch: `git push -u origin <branch>`.

## PR

Open the PR with `gh pr create`, filling every section of `.github/pull_request_template.md`. "Why" gives the change's direct reason, not that the repo is a portfolio piece. "Summary" is 2–3 lines, and "Tried in the running app" gives the result of the Running app step. In "How AI was used", list only interactions that changed the PR, one short line each, with the user's corrections separate from slips the agent caught itself. Questions the user asked to understand the code aren't recorded, and prompts aren't quoted.

Then check the new PR against `.claude/skills/finish-pr/SKILL.md` § 2 and fix what's missing. The user reviews and merges it on GitHub; never merge it yourself.
