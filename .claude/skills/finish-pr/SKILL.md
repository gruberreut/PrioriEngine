---
name: finish-pr
description: Finish a branch in this repo. With no PR yet, run the finishing steps: task files, the user's feedback, /code-review, trying UI changes in the running app, the divergence check, then push (asking the user first only if the review had meaningful findings) and open the PR. With a PR (the number given, or the current branch's): if it is OPEN, audit it for merge readiness (every PR template section filled, commits match the description, task-file rule met) and report "ready to merge" or what's missing, without ever merging; if it is MERGED, run the post-merge cleanup and confirm a clean main in sync with origin/main; if it is CLOSED unmerged, report and stop. Use when the user types /finish-pr or asks to finish, push, open a PR for, wrap up, check, or clean up after a branch or PR.
argument-hint: "[pr-number]"
---

# Finish a branch

Arguments: `$ARGUMENTS` (optional PR number).

This skill holds the finishing steps of `AGENTS.md` § Branch Workflow. **Never merge a PR**, and never push to `main`. A commit needs the user's explicit approval, which also covers the push and the PR when `/code-review` has no meaningful findings (`AGENTS.md` § Execution Approval Policy). A finding is meaningful when it leads to a change on the branch, or when you disagree with it.

## 1. Find the PR

- If a PR number was given: `gh pr view <number> --json number,state,title,body,headRefName,url`
- Otherwise: `gh pr view --json number,state,title,body,headRefName,url` (the PR for the current branch)

If a number was given and no PR is found, say so and stop. If none was given and the current branch is `main`, say there is no branch to finish and stop. If none was given and the current branch has no PR, go to step 1a. Otherwise branch on `state`.

## 1a. No PR yet: finish the branch

The agent follows these steps when the work on a branch is done and ready to push; the user doesn't need to type `/finish-pr` for it. Refer to a step by its name, not its number.

1. **Task files.** Update the task files for the completed work, archiving finished ones, as a commit on the branch (`AGENTS.md` § Task Tracking).
2. **Feedback.** Go through the user's messages since the branch started and list each piece of feedback on the work, as `.claude/skills/learn-from-feedback/SKILL.md` defines it. Run that skill now for any that hasn't been through it. Then show the user a table with one row each: the feedback, its principle, the existing rule or check you found (or "none"), and the guard or outcome. Say so if there was no feedback. Commit the guards and task items this step added before going on, once the user approves them.
3. **Review.** Run `/code-review` on the branch. If it has meaningful findings, fix them in the working tree without committing, show the user the findings, the fixes and any you disagree with, and commit once they approve.
4. **Running app.** If the branch changes `apps/web`, or API behaviour the UI shows, try it in the running app (the `/run` skill or Claude in Chrome). Otherwise, or if the app can't be run, the PR says "no" and why. Storybook review stays the user's.
   - **Server:** port 3001 must be free first (`lsof -i :3001`). The web server always calls the API there, so another checkout's API would answer instead of this branch's. If it's taken by a server you didn't start, ask the user to stop it.
   - **Data:** use a throwaway database, not the user's `priori_dev`. `createdb priori_app_check`, then run `npm run db:migrate -w @priori/api`, `npm run db:seed -w @priori/api` and `npm run dev`, each with `DATABASE_URL=postgresql://localhost/priori_app_check`.
   - **Flows:** go through each changed flow at 360px and 1280px wide. Confirm the width with `window.innerWidth`: a desktop browser window may not go as narrow as 360px, and then needs device emulation or a narrow iframe.
   - **Problems:** handle one like a finding in the Review step. After any later change to the UI or the API, go through the flows it affects again.
   - **Afterwards:** tell the user what you checked, with screenshots where the layout changed. Stop the servers you started and `dropdb priori_app_check`.
5. **Divergence.** `git fetch origin`, then check divergence in both directions: `git log HEAD..origin/main` (remote commits the branch lacks) and `git log origin/main..HEAD` (exactly the commits the PR will carry). Stop and ask the user if the branch carries a commit they didn't approve for it, or if the new commits on `main` change the same files.
6. **Push.** Check that `git status --short` is empty, so nothing the PR describes is left uncommitted. Push the branch: `git push -u origin <branch>`.
7. **PR.** Open the PR with `gh pr create`, filling every section of `.github/pull_request_template.md`. "Summary" is 2–3 lines, and "Tried in the running app" gives the result of the Running app step. In "How AI was used", list only interactions that changed the PR, one short line each, with the user's corrections separate from slips the agent caught itself. Questions the user asked to understand the code aren't recorded, and prompts aren't quoted.

Then audit the new PR as in § 2. The user reviews and merges it on GitHub.

## 2. OPEN — audit for merge readiness

Run `git fetch origin` first. If the PR's `headRefName` isn't the current branch, compare against `origin/<headRefName>` instead of `HEAD` below, and say so.

**a. PR template.** Read `.github/pull_request_template.md`. For every `##` section in it, check the PR body has the same heading with real content under it. A section counts as a gap if it is missing, empty, or holds only the template's own text: its `<!-- ... -->` comment (strip HTML comments before judging) or the unanswered "Tried in the running app" line. "How I verified it" needs content besides that line. List the gaps. If there are any, offer to fill them: draft the content from the commits and diff, show the user the **complete new body**, and run `gh pr edit <number> --body-file <file>` only after they approve it. Write the file to the scratchpad directory.

**a1. Summary and running app.** "Summary" is 2–3 lines covering what changed, how it was verified and known gaps. "How I verified it" has the "Tried in the running app" line, answered "yes" with the flows and widths checked, or "no" with a reason. For a PR that changes `apps/web`, or API behaviour the UI shows, the reason must say why the app couldn't be tried, and a "yes" must cover the UI and API commits made since the check. Never draft a "yes" from the diff: when the line is missing, unanswered or out of date, do the Running app step of § 1a now, or answer "no" with the reason. List what's missing with the gaps from a.

**a2. Feedback outcomes.** In "How AI was used", every correction and every slip ends with what it led to (`→ check:`, `→ guide:`, `→ rule:`, `→ task § N` or `→ one-off`; `.claude/skills/learn-from-feedback/SKILL.md`). A `→ guide:` whose file is only the thing that was corrected is a gap too: the skill says when that tag applies. Feedback given after the PR was opened goes through the Feedback step of § 1a as well. List the lines without a valid outcome, and offer to add them the same way as in a.

**b. Commits vs description.** Run `git log origin/main..HEAD` (and `git diff --stat origin/main...HEAD`). Check the commits and changed files match what "What changed" describes: flag commits or files the description doesn't account for, and described changes with no matching commit. Also note if `git log HEAD..origin/main` is non-empty (the branch is behind main).

**c. Task-file rule** (see `AGENTS.md` § Task Tracking and the push hook `.claude/hooks/check-tasks.sh`). Met if either:
- the PR changes a task file (`git diff -M --name-status origin/main...HEAD -- tasks/`) in a way that reflects its work; an unedited move into `tasks/done/` (`R100`) isn't enough on its own, or
- a commit message has a `Tasks: none — <reason>` line, and the reason is accurate (the change really has nothing to track).

**c2. Required checks.** If the PR changes `.github/workflows/`, list the job names that run on pull requests to `main` after the change, and the required checks in the ruleset (`gh api repos/{owner}/{repo}/rulesets`, then `gh api repos/{owner}/{repo}/rulesets/<id>` for "main: PR checks required"). Flag any new or renamed job missing from the required checks, and any required check no job provides any more: until the ruleset is updated, a red job doesn't block the merge, or a required check can never pass. Updating the ruleset is the user's step on GitHub.

**d. Report.** End with either **Ready to merge** (and the PR URL) or a short list of what's missing. Merging is the user's step on GitHub.

## 3. MERGED — clean up

For the PR's `headRefName`: `git checkout main`, `git pull --ff-only`, then delete the branch locally and on the remote. Before deleting, check that the local branch's tip is the PR's last commit (`git rev-parse <headRefName>` equals `gh pr view <number> --json headRefOid --jq .headRefOid`); if it isn't, stop and ask. If it is, delete with `git branch -D`: after a rebase or squash merge, git doesn't see the branch as merged, and `-d` can refuse. If the remote branch is already gone, say so and continue.

Finish by running `git status -sb` and confirm it shows `## main...origin/main` with no ahead/behind count and no changes. Report anything else as not clean.

Then check whether a harness review is due, from the last review row of `.claude/skills/harness-review/context-size.md` (the last one whose "After" is `baseline` or `review PR #N`). It's due when that row's "After" is `baseline` (no review yet), when its date is a month or more ago, or when 10 or more PRs have merged after the review PR it names (`gh pr list --state merged --search "merged:>$(gh pr view <N> --json mergedAt --jq .mergedAt)" --limit 100 --json number --jq length`, with `<N>` from "review PR #N"; the review's own PR and the PRs merged before it don't count). If that review PR isn't merged yet, the review is still in progress: it isn't due. If the lookup fails or returns nothing (a wrong number, or the PR was closed unmerged), say so in the report instead of treating it as not due. If it's due, end the report with "Harness review due: run `/harness-review`" and the reason. If it isn't due, don't mention the harness review at all: no count, no "not due yet", no forecast.

## 4. CLOSED (not merged)

Report that the PR was closed without merging, with its URL, and stop. Don't delete the branch.
