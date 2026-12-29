## 36. Naming consistency lint (`priori-name-lint`)

Prompted by §10.5 (the loading screen still said "Priori"). Add a check that catches this class of drift automatically instead of relying on it being noticed by eye.

**Scope:** the product name is undecided, so the app is called "the app" (`AGENTS.md` § Naming). The lint flags "Priori", "Tendril" and "TempAppName" used as the product name in `apps/web`, and its message says to write "the app" instead. Allowed uses:
- "Priori Engine", the backend's name
- Internal identifiers that stay until §41: the `--tendril-*` CSS custom-property prefix, the `Tendril.tsx` icon component with its imports and uses, and the `'tendril-theme'` localStorage key
- The names of the "Tendril" files in `documentation/`, which `Select.mdx`, `Sheet.mdx` and a comment in `useIsWideContainer.ts` cite, until §41 renames them

- [ ] Add a check (a small Node script, or a `grep`-based check wired into an existing lint/CI step) that scans `apps/web` for the standalone words "Priori", "Tendril" and "TempAppName" (case-insensitive, word-boundary match so "Priority"/"prioritize" aren't false positives) and allow-lists "Priori Engine" plus the other allowed uses listed above
- [ ] Decide whether it runs as part of `npm run typecheck`/`npm test`, a dedicated `npm run lint:naming` script, or a pre-commit hook
- [ ] Fix any occurrence the check turns up in `apps/web` (write "the app", except the allow-listed cases)
- [ ] Once §41 (real-name integration) lands, change the fix the check suggests from "the app" to the real name, and drop the exceptions §41 made unnecessary
