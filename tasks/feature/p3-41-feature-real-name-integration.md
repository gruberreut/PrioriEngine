## 41. Integrate the app's real name (`real-name-integration`)

"Tendril" turned out to already be in use by another app/company, and a real replacement name hasn't been chosen yet. Until then, the product is called "the app" wherever its name would appear (`AGENTS.md` § Naming). This task applies the real name once there is one, and finishes the renames deferred until then.

**Rejected for the time without a name:**
- Keeping the "TempAppName" placeholder in visible text: it looks unfinished to visitors.
- Using "Tendril" labelled as a working title: it's another company's name, whatever the label says.

**Where "TempAppName" is left:** only in internal docs and task files: `documentation/ARCHITECTURE.md`, `documentation/PROCESS.md`, `documentation/DESIGN-TOKENS-BY-COMPONENT.md`, `documentation/techDesign/ai-integration/hld.md`, § 24, § 33, § 35, § 37, and the archive in `tasks/TASKS-DONE.md`, which stays as history.

**Internal identifiers and file names still using "Tendril"** — left alone, since renaming them before there's a real name would mean renaming them twice:
- The `--tendril-*` CSS custom-property prefix — Layer 1 of the token system, 129 occurrences in `tokens.css` alone (`apps/web/AGENTS.md`'s Design tokens section, `documentation/DESIGN-TOKENS-BY-COMPONENT.md`)
- The `Tendril.tsx` icon component and its import (`LoadingScreen.tsx`, `NavBar.tsx`, `Button.stories.tsx`)
- The `'tendril-theme'` `localStorage` key (`useTheme.ts` and the duplicate inline copy in `index.html`'s anti-flash script) — changing the key resets any tester's already-stored theme preference unless handled (e.g. read the old key as a fallback once, or accept the reset for an alpha-stage audience)
- The Tendril-named doc and two artboard images (filenames, not just content): `documentation/Tendril - color story migration plan.md` (~72 internal references), `documentation/Tendril components design.png`, `documentation/Tendril Select component.png` (its file name shows in Storybook, in `Select.mdx` and `Sheet.mdx`)

**Also once a name is chosen:**
- [ ] Update `AGENTS.md`'s Naming section from "undecided, write "the app"" to the real name, and state it as settled
- [ ] Replace "TempAppName" with the real name in the files listed above, except the archive
- [ ] Go through the visible places that say "the app" in place of a name, and use the real name where it reads better: `README.md`, `apps/web/README.md`, `About.mdx`, `Button.mdx`
- [ ] Set the browser tab title in `apps/web/index.html`, which is still "web"
- [ ] Decide whether `LoadingScreen` shows the name again. It had a wordmark under the icon, removed while there is no name; the icon's accessible label is "Loading"
- [ ] Rename the internal identifiers listed above, handling the `localStorage` key migration decision
- [ ] Rename the doc and the two artboard images (`git mv`) and update the cross-references to their filenames in the task files, `TASKS-DONE.md`, `DESIGN-TOKENS-BY-COMPONENT.md` and `apps/web`
- [ ] Update §36's naming lint: the fix it suggests becomes the real name instead of "the app", and the exceptions for the renamed identifiers and files go
- [ ] Rename the "Priori Beta Feedback" Google Form's title and question text (§37) — first real rename for the form, since it was deliberately left saying "Priori" until there is a name
- [ ] Decide whether repo-identity naming (`package.json`'s `"name": "priori"`, `README.md`) should also change, as a separate call from the in-app product name
- [ ] Storybook re-review isn't expected to be needed for the text/identifier rename itself, but confirm nothing visually regresses (e.g. the `Tendril.tsx` icon file, if renamed, still resolves everywhere it's imported)
