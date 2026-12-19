#!/usr/bin/env bash
# PreToolUse hook for `git commit`: remind the agent to check the task files.
# Only a reminder; the push hook (check-tasks.sh) is the one that blocks.

source "$(dirname "$0")/lib/runs-git.sh"
runs_git commit || exit 0

echo '{"hookSpecificOutput":{"hookEventName":"PreToolUse","additionalContext":"Before committing: check the task files in tasks/ and update them to reflect completed work if needed."}}'
