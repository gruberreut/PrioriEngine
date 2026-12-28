## 102. Keep secrets out of the repo (`secret-scanning`)

A secret (an API key, a database password, a token) that reaches this public repo has to be cancelled and replaced: deleting it in a later commit leaves it in the history. Nothing here would stop one today. On 2026-12-28, GitHub's secret scanning and push protection were both off, `.gitignore` didn't cover `.env` files, and no hook or CI step looked for secrets. No `.env` file was tracked, but the code and history haven't been scanned.

It matters more once there are real secrets: the AI integration (§ 52) adds `ANTHROPIC_API_KEY`, and deployment (§ 38) a production database.

- [ ] Turn on secret scanning and push protection in the repo's settings on GitHub (the user's step; free for public repos). Check with `gh api repos/{owner}/{repo} --jq .security_and_analysis`
- [ ] Ignore `.env` files in `.gitignore`, except an example file that holds names and no values
- [ ] Choose the scanner (e.g. gitleaks) and how it's installed. It's a new tool, so agree it with the user. In CI, only GitHub's own actions are used, so run the scanner as a command, with its version pinned
- [ ] Scan the code and the whole git history once. Report findings to the user privately, never in a PR, task file or commit message, and without printing the secret. A real one is cancelled and replaced first; then decide with the user whether to clean the history
- [ ] Block a commit whose staged changes hold a secret. Prefer a git hook to a Claude Code hook, so that it covers commits made by hand and by other tools, and make its message say how to handle a false alarm
- [ ] Run the scanner in CI on every PR, for commits made without the hook. A new job must be added to the "main: PR checks required" ruleset, or a red check won't block the merge

**Verified by:** GitHub shows both settings on; a commit with a fake key in a recognized format is blocked by the hook; the CI command fails on the same commit locally, without pushing it; and the history scan has no unresolved findings.
