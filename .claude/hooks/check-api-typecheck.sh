#!/usr/bin/env bash
# PreToolUse hook for `git commit`: block the commit if apps/api or packages/engine
# has changes (staged or not, to cover `git commit -a`) and
# `npm run typecheck -w @priori/api` fails. The engine counts because the API
# imports its source directly (`@priori/engine` exports src/index.ts).
# tsx and Vitest strip types without checking them, so a type error
# would otherwise pass the tests and run in dev.
# Exit 2 blocks the tool call; stderr is the reason.

source "$(dirname "$0")/lib/runs-git.sh"
runs_git commit || exit 0

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

# Commit touches neither the API nor the engine it imports: nothing to check.
[ -n "$(git status --porcelain -- apps/api packages/engine)" ] || exit 0

# Same known limitation as check-web-lint.sh: checks the working tree, not the
# staged snapshot.
if ! output=$(npm run typecheck -w @priori/api 2>&1); then
  {
    echo "Commit blocked: apps/api or packages/engine has changes and \`npm run typecheck -w @priori/api\`"
    echo "fails. Fix the type errors below, then commit again (apps/api/CLAUDE.md § Type Checking)."
    echo
    printf '%s\n' "$output" | tail -40
  } >&2
  exit 2
fi
exit 0
