## 41. Integrate the app's real name (`real-name-integration`)

"Tendril" turned out to already be in use by another app/company; a real replacement name hasn't been chosen yet. In the meantime, every user-facing mention of the app's name was swept to the placeholder **"TempAppName"** (`AGENTS.md`'s Naming section, `LoadingScreen.tsx`, `Button.mdx`, `ARCHITECTURE.md`, `DESIGN-TOKENS-BY-COMPONENT.md`, and the relevant prose in the task files). This task is the follow-up once a real name lands — both applying it, and finishing the parts the placeholder pass deliberately deferred.

**Deliberately left untouched by the TempAppName pass** — the placeholder swap was user-facing text only, not internal identifiers, since renaming those twice (once to a placeholder, again to the real name) is wasted effort. This task does that rename for real, once, when there's a real name to land on:
- The `--tendril-*` CSS custom-property prefix — Layer 1 of the token system, 129 occurrences in `tokens.css` alone (`apps/web/AGENTS.md`'s Design tokens section, `documentation/DESIGN-TOKENS-BY-COMPONENT.md`)
- The `Tendril.tsx` icon component and its import (`LoadingScreen.tsx`, `NavBar.tsx`, `Button.stories.tsx`)
- The `'tendril-theme'` `localStorage` key (`useTheme.ts` and the duplicate inline copy in `index.html`'s anti-flash script) — changing the key resets any tester's already-stored theme preference unless handled (e.g. read the old key as a fallback once, or accept the reset for an alpha-stage audience)
- The two Tendril-named docs and the artboard image left alone (filenames, not just content) since renaming a file without a chosen name felt premature: `documentation/Tendril - color story migration plan.md` (~72 internal references, also skipped in the placeholder pass for the same reason), `documentation/Tendril components design.png`

**Also once a name is chosen:**
- [ ] Update `AGENTS.md`'s Naming section from "unsettled, use TempAppName" to the real name, and state it as settled
- [ ] Sweep every "TempAppName" occurrence (the files listed above) to the real name
- [ ] Rename the internal identifiers listed above, handling the `localStorage` key migration decision
- [ ] Rename the two docs and the artboard image (`git mv`) and update the ~15 cross-references to their filenames in the task files, `TASKS-DONE.md` and `DESIGN-TOKENS-BY-COMPONENT.md`
- [ ] Update §36's naming-lint target string from "TempAppName" to the real name
- [ ] Rename the "Priori Beta Feedback" Google Form's title and question text (§37) — first real rename for the form, since it was deliberately left saying "Priori" through the TempAppName pass
- [ ] Decide whether repo-identity naming (`package.json`'s `"name": "priori"`, `README.md`) should also change, as a separate call from the in-app product name
- [ ] Storybook re-review isn't expected to be needed for the text/identifier rename itself, but confirm nothing visually regresses (e.g. the `Tendril.tsx` icon file, if renamed, still resolves everywhere it's imported)
