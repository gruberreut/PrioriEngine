---
name: finish-pr
description: Finalize a GitHub PR for this repo — the PR number given, or else the current branch's PR. If it is OPEN, audit it for merge readiness (every PR template section filled, commits match the description, task-file rule met) and report "ready to merge" or what's missing, without ever merging. If it is MERGED, run the post-merge cleanup from CLAUDE.md § Branch Workflow and confirm a clean main in sync with origin/main. If it is CLOSED unmerged, report and stop. Use when the user types /finish-pr or asks to finish, wrap up, check, or clean up after a PR.
argument-hint: "[pr-number]"
---

# Finish a PR

Arguments: `$ARGUMENTS` (optional PR number).

The branch workflow this skill serves is defined in `CLAUDE.md` § Branch Workflow; read that section now and treat it as the source of truth. **Never merge a PR**, and never push to `main`.

## 1. Find the PR

- If a PR number was given: `gh pr view <number> --json number,state,title,body,headRefName,url`
- Otherwise: `gh pr view --json number,state,title,body,headRefName,url` (the PR for the current branch)

If no PR is found, say so and stop.

Then branch on `state`.

## 2. OPEN — audit for merge readiness

Run `git fetch origin` first. If the PR's `headRefName` isn't the current branch, compare against `origin/<headRefName>` instead of `HEAD` below, and say so.

**a. PR template.** Read `.github/pull_request_template.md`. For every `##` section in it, check the PR body has the same heading with real content under it. A section counts as a gap if it is missing, empty, or holds only the template's `<!-- ... -->` placeholder comment (strip HTML comments before judging). List the gaps. If there are any, offer to fill them: draft the content from the commits and diff, show the user the **complete new body**, and run `gh pr edit <number> --body-file <file>` only after they approve it. Write the file to the scratchpad directory.

**a2. Feedback outcomes.** In "How AI was used", every correction and every slip ends with what it led to (`→ check:`, `→ guide:`, `→ rule:`, `→ task § N` or `→ one-off`; `.claude/skills/learn-from-feedback/SKILL.md`). List the lines without one, and offer to add them the same way as in a.

**b. Commits vs description.** Run `git log origin/main..HEAD` (and `git diff --stat origin/main...HEAD`). Check the commits and changed files match what "What changed" describes: flag commits or files the description doesn't account for, and described changes with no matching commit. Also note if `git log HEAD..origin/main` is non-empty (the branch is behind main).

**c. Task-file rule** (see `CLAUDE.md` § Task Tracking and the push hook `.claude/hooks/check-tasks.sh`). Met if either:
- the PR changes a task file (`git diff -M --name-status origin/main...HEAD -- tasks/`) in a way that reflects its work; an unedited move into `tasks/done/` (`R100`) isn't enough on its own, or
- a commit message has a `Tasks: none — <reason>` line, and the reason is accurate (the change really has nothing to track).

**c2. Required checks.** If the PR changes `.github/workflows/`, list the job names that run on pull requests to `main` after the change, and the required checks in the ruleset (`gh api repos/{owner}/{repo}/rulesets`, then `gh api repos/{owner}/{repo}/rulesets/<id>` for "main: PR checks required"). Flag any new or renamed job missing from the required checks, and any required check no job provides any more: until the ruleset is updated, a red job doesn't block the merge, or a required check can never pass. Updating the ruleset is the user's step on GitHub.

**d. Report.** End with either **Ready to merge** (and the PR URL) or a short list of what's missing. Merging is the user's step on GitHub.

## 3. MERGED — clean up

Run the post-merge step of `CLAUDE.md` § Branch Workflow ("Afterwards", step 7) for the PR's `headRefName`. Before deleting, check that the local branch's tip is the PR's last commit (`git rev-parse <headRefName>` equals `gh pr view <number> --json headRefOid --jq .headRefOid`); if it isn't, stop and ask. If it is, delete with `git branch -D`: after a rebase or squash merge, git doesn't see the branch as merged, and `-d` can refuse. If the remote branch is already gone, say so and continue.

Finish by running `git status -sb` and confirm it shows `## main...origin/main` with no ahead/behind count and no changes. Report anything else as not clean.

Then check whether a harness review is due, from the last row of `.claude/skills/harness-review/context-size.md`. It's due when that row's "After" is `baseline` (no review yet), when its date is a month or more ago, or when 10 or more PRs have merged after the review PR it names (`gh pr list --state merged --search "merged:>$(gh pr view <N> --json mergedAt --jq .mergedAt)" --limit 100 --json number --jq length`, with `<N>` from "review PR #N"; the review's own PR and the PRs merged before it don't count). If that review PR isn't merged yet, the review is still in progress: it isn't due. If the lookup fails or returns nothing (a wrong number, or the PR was closed unmerged), say so in the report instead of treating it as not due. If it's due, end the report with "Harness review due: run `/harness-review`" and the reason. If it isn't due, don't mention the harness review at all: no count, no "not due yet", no forecast.

## 4. CLOSED (not merged)

Report that the PR was closed without merging, with its URL, and stop. Don't delete the branch.
