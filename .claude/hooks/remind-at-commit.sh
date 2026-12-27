#!/usr/bin/env bash
# PreToolUse hook for `git commit`: remind the agent of the two steps that are
# easy to forget: the task files, and learning from the user's feedback.
# Only a reminder; the push hook (check-tasks.sh) is the one that blocks. The
# agent may read it only after the commit has run, so it says what to do then.

source "$(dirname "$0")/lib/runs-git.sh"
runs_git commit || exit 0

jq -n --arg reminder "Check two things for this commit; if it has already run, put what's missing in a follow-up on this branch. (1) Task files: update tasks/ to reflect completed work if needed. (2) Feedback: if the user's messages since the previous commit asked for a change, corrected something, or showed that something was unclear, run the learn-from-feedback skill for each one that hasn't been through it, and show the user the result." \
  '{hookSpecificOutput: {hookEventName: "PreToolUse", additionalContext: $reminder}}'
