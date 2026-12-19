#!/usr/bin/env bash
# PreToolUse hook for `git push`: block the push if the outgoing commits change
# no task file (tasks/<category>/ or tasks/done/), unless a commit message opts
# out with a line starting "Tasks: none".
# Exit 2 blocks the tool call; stderr is the reason.

source "$(dirname "$0")/lib/runs-git.sh"
runs_git push || exit 0

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

# No origin/main to compare against (fresh clone, offline): don't block.
git rev-parse --verify --quiet origin/main >/dev/null || exit 0

# Known limitation: checks HEAD, so `git push origin <other-branch>` checks the wrong commits; accepted, since the workflow always pushes the current branch.

# Nothing outgoing (e.g. deleting a remote branch from main).
[ -n "$(git rev-list origin/main..HEAD)" ] || exit 0

# An unedited move into tasks/done/ (R100) only tidies up, so it doesn't count.
# Ticking the last items and archiving in one PR is an edited move, and does.
task_changes=$(git diff -M --name-status origin/main...HEAD -- tasks/bug tasks/ai-process tasks/tech tasks/feature tasks/done |
  grep -Ev $'^R100\t[^\t]+\ttasks/done/')
[ -n "$task_changes" ] && exit 0
git log --format=%B origin/main..HEAD | grep -q '^Tasks: none' && exit 0

cat >&2 <<'EOF'
Push blocked: the outgoing commits (origin/main..HEAD) change no task file in
tasks/ (moving a finished one into tasks/done/ unedited doesn't count). Update
the task files for the completed work, or, if there is genuinely nothing to
track, add a line "Tasks: none — <reason>" to one of the commit messages.
EOF
exit 2
