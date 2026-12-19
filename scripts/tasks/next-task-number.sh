#!/usr/bin/env bash
# Prints the next free task-file number:
#   section  a new section (## N.)
#   bug      a new known bug (### 10.N)
# Numbers are shared across everything in tasks/ (CLAUDE.md § Task Tracking). It
# reads the headings, so branches that still have the old TASKS-*.md files count
# too. It counts the working tree and every remote branch, so a number
# already taken on an open PR's branch isn't handed out again.
set -euo pipefail

case "${1:-}" in
  section) pattern='^## [0-9]+\.'; number='s/^## ([0-9]+)\..*/\1/' ;;
  bug)     pattern='^### 10\.[0-9]+'; number='s/^### 10\.([0-9]+).*/\1/' ;;
  *) echo "usage: $0 section|bug" >&2; exit 1 ;;
esac

cd "$(git rev-parse --show-toplevel)"
git fetch --quiet --prune origin || echo "warning: git fetch failed; counting the remote branches as last fetched" >&2

highest=$(
  {
    grep -rhE --include='*.md' "$pattern" tasks || true
    for ref in $(git for-each-ref --format='%(refname)' refs/remotes/origin | grep -v '/HEAD$'); do
      git grep -hE "$pattern" "$ref" -- 'tasks/*.md' || true
    done
  } | sed -E "$number" | sort -n | tail -1
)

next=$(( ${highest:-0} + 1 ))
if [ "$1" = bug ]; then echo "10.$next"; else echo "$next"; fi
