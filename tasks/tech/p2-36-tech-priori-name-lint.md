## 36. Naming consistency lint (`priori-name-lint`)

Prompted by §10.5 (the loading screen still said "Priori"). Add a check that catches this class of drift automatically instead of relying on it being noticed by eye.

**Updated scope:** the app's name is currently the placeholder "TempAppName" (see `CLAUDE.md`'s Naming section — "Tendril" turned out to already be in use elsewhere and is being replaced). The lint should flag both stray "Priori" and stray "Tendril" as product-name text in `apps/web`, outside their correct uses: "Priori Engine" (the backend, unaffected by the rename) and internal identifiers deliberately left alone by the TempAppName pass — the `--tendril-*` CSS custom-property prefix, the `Tendril.tsx` icon component and its import, and the `'tendril-theme'` localStorage key. §10.5 and the `LoadingScreen.tsx` wordmark/label are already fixed (now read "TempAppName"), so the check should start clean today.

- [ ] Add a check (a small Node script, or a `grep`-based check wired into an existing lint/CI step) that scans `apps/web` for the standalone words "Priori" and "Tendril" (case-insensitive, word-boundary match so "Priority"/"prioritize" aren't false positives) and allow-lists "Priori Engine" plus the specific internal identifiers listed above
- [ ] Decide whether it runs as part of `npm run typecheck`/`npm test`, a dedicated `npm run lint:naming` script, or a pre-commit hook
- [ ] Fix any occurrence the check turns up in `apps/web` (rename to "TempAppName", except the allow-listed cases)
- [ ] Once §41 (real-name integration) lands, update the check's target string from "TempAppName" to the real name
