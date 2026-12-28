#!/usr/bin/env bash
# Prints the next free number for a new file:
#   section   a task section, e.g. 103
#   bug       a known bug, e.g. 10.25
#   decision  a decision record, as four digits; every decisions/ folder shares them
# It reads the numbers in the file names, in the working tree and on every remote
# branch, so a number already taken on an open PR's branch isn't handed out again.
set -euo pipefail

case "${1:-}" in
  section)  number_in_path='s#^tasks/(.*/)?(p[1-3]-)?([0-9]+)-[^/]*\.md$#\3#p';     format='%d\n' ;;
  bug)      number_in_path='s#^tasks/(.*/)?(p[1-3]-)?10\.([0-9]+)-[^/]*\.md$#\3#p'; format='10.%d\n' ;;
  decision) number_in_path='s#^(.*/)?decisions/([0-9]{4})-[^/]*\.md$#\2#p';         format='%04d\n' ;;
  *) echo "usage: $0 section|bug|decision" >&2; exit 1 ;;
esac

cd "$(git rev-parse --show-toplevel)"
git fetch --quiet --prune origin || echo "warning: git fetch failed; counting the remote branches as last fetched" >&2

highest=$(
  {
    git ls-files --cached --others --exclude-standard
    for ref in $(git for-each-ref --format='%(refname)' refs/remotes/origin | grep -v '/HEAD$'); do
      git ls-tree -r --name-only "$ref"
    done
  } | sed -nE "$number_in_path" | sort -n | tail -1
)

# 10# keeps a leading zero from being read as octal.
printf "$format" $(( 10#${highest:-0} + 1 ))
