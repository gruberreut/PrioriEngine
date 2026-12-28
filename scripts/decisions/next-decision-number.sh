#!/usr/bin/env bash
# Prints the next free decision record number, as four digits. Numbers are shared
# by every decisions/ folder. It counts the working tree and every remote branch,
# so a number already taken on an open PR's branch isn't handed out again.
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"
git fetch --quiet --prune origin || echo "warning: git fetch failed; counting the remote branches as last fetched" >&2

highest=$(
  {
    git ls-files --cached --others --exclude-standard
    for ref in $(git for-each-ref --format='%(refname)' refs/remotes/origin | grep -v '/HEAD$'); do
      git ls-tree -r --name-only "$ref"
    done
  } | sed -nE 's#^(.*/)?decisions/([0-9]{4})-.*\.md$#\2#p' | sort -n | tail -1
)

# 10# keeps a leading zero from being read as octal.
printf '%04d\n' $(( 10#${highest:-0} + 1 ))
