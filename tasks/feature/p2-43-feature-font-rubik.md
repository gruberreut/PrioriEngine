## 43. Default font: Rubik (`font-rubik`)

Switch the app's default typeface (`--font-sans` in `tokens.css`, currently `system-ui, 'Segoe UI', Roboto, sans-serif`) to Rubik. Rubik must render correctly for the same language set §33 already commits to — major European languages plus Hebrew — so glyph coverage (Latin Extended + Hebrew) is a hard requirement, not just a look-and-feel swap.

**Relationship to §33:** this is the font/typeface decision; §33 (Localization support) is the separate string-translation/i18n-library/RTL-layout effort. Rubik natively supports Hebrew (it's a Google Font published in both Latin and Hebrew variants), which makes it a reasonable pick ahead of §33's RTL work landing, but this task can proceed independently of §33's timeline.

- [ ] Confirm Rubik's Hebrew variant covers the actual glyph/niqqud needs (base Hebrew letters at minimum; confirm whether niqqud/vowel points are needed anywhere in the product before assuming they're out of scope)
- [ ] Decide how the font is served — self-hosted `.woff2` files (no external request, works offline, consistent with this app's local-first direction) vs. Google Fonts CDN link. Per `AGENTS.md`'s "smallest footprint" guidance, weigh this explicitly rather than defaulting to the CDN
- [ ] Add the chosen font files/`@font-face` declarations (if self-hosted) or `<link>`/`@import` (if CDN), covering both Latin and Hebrew subsets
- [ ] Update `--font-sans` in `tokens.css` to `'Rubik', system-ui, 'Segoe UI', Roboto, sans-serif` (keep the existing stack as fallback)
- [ ] Decide whether `--font-heading` also moves to Rubik or stays on its own stack — currently identical to `--font-sans`'s old value, so this is a real choice, not automatic
- [ ] Verify rendering across the existing component set in Storybook, in both LTR text and a sanity check with Hebrew sample text (a temporary story or manual check — real Hebrew strings don't exist yet since §33 hasn't shipped translations)
- [ ] Confirm no layout regressions from Rubik's metrics differing from the system-ui stack (line-height, `TaskCard` title truncation, button label widths at `sm` size)
- [ ] Write a decision record (`AGENTS.md` § Decision Records) for the font choice, if it needs one, and why (Hebrew + European-language glyph support, self-hosted vs. CDN decision)
