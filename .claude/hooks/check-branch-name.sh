#!/usr/bin/env bash
# PreToolUse hook for `git push`: block the push when the current branch isn't
# named <type>/<short-description> (CLAUDE.md § Branch Workflow).
# Exit 2 blocks the tool call; stderr is the reason.

source "$(dirname "$0")/lib/runs-git.sh"
runs_git push || exit 0

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

# Known limitation: checks the branch checked out in the project folder, so `git -C <dir> push` or `git push origin <other-branch>` is judged by the wrong name; accepted, since the workflow always pushes the current branch from the project folder (same as check-tasks.sh).

branch=$(git branch --show-current)

# Detached HEAD, or main (pushes to main are blocked by the ruleset; pushes
# made from main, like deleting a merged remote branch, aren't branch pushes).
[ -n "$branch" ] && [ "$branch" != "main" ] || exit 0

[[ "$branch" =~ ^(feat|fix|chore|docs|refactor|test|ci)/[a-z0-9]+(-[a-z0-9]+)*$ ]] && exit 0

cat >&2 <<MSG
Push blocked: branch "$branch" isn't named <type>/<short-description>, where
<type> is feat, fix, chore, docs, refactor, test or ci and the description is
lowercase words joined by hyphens (e.g. fix/duplicate-context-option). Rename
it with: git branch -m <type>/<short-description>
See CLAUDE.md § Branch Workflow.
MSG
exit 2
