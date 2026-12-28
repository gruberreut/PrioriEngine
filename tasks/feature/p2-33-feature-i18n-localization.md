## 33. Localization support (`i18n-localization`)

Add support for major European languages plus Hebrew. Hebrew is RTL, which touches layout (not just string translation) — this connects directly to the carousel's swipe direction, which is currently parameterized (swipe-right reveals results) and may need to follow locale direction; that's decided as part of this section, below.

No i18n library, translation source, or language list is chosen yet — per `AGENTS.md`'s "smallest footprint" guidance, decide these before implementation starts rather than defaulting to a large framework.

### Decisions needed first

- [ ] Choose an i18n library for `apps/web` (e.g. `react-i18next`, `react-intl`, or a minimal custom key-lookup hook) — weigh against actual current needs (no plurals/date-formatting complexity yet beyond what's already hand-rolled) vs. not foreclosing richer formatting later
- [ ] Confirm the language list: major European languages — candidates are English (default), Spanish, French, German, Italian, Portuguese — plus Hebrew. Confirm the exact set and priority order with the user before translating strings
- [ ] Decide where translation strings live (JSON per locale under e.g. `apps/web/src/locales/`) and the key structure (flat vs. namespaced per feature)
- [ ] Decide the source of translations — machine-translated first pass vs. professionally translated, and who reviews Hebrew specifically since it's the one non-Latin-script, RTL entry

### RTL (Hebrew)

- [ ] Decide the RTL mechanism: `dir="rtl"` on `<html>`/root driven by active locale, plus CSS logical properties (`margin-inline-start` etc.) instead of physical `left`/`right` in component CSS going forward
- [ ] Audit existing components/pages for hardcoded physical-direction CSS (`left`/`right`, `margin-left`/`margin-right`, transforms) that would break under RTL — the design-token layers (`tokens.css`) and any migrated TempAppName primitives (§22/§24) are the first place to check since they're the newest, most consistently-built code
- [ ] Decide, after UX testing, whether the carousel's swipe direction flips with `dir` or stays fixed, and implement accordingly
- [ ] Verify date/number formatting (`priority_updated_at`, `due_date`, durations) renders correctly for Hebrew locale via the chosen i18n library rather than hand-rolled formatting

### Implementation

- [ ] Extract all user-facing strings currently hardcoded in `apps/web/src` components/pages into the chosen translation-key structure
- [ ] Add a locale-switching mechanism — decide whether this reuses the settings-screen placeholder from §23 (deferred) or needs its own entry point sooner
- [ ] Persist the user's chosen locale (localStorage for now, consistent with how theme preference is handled today; revisit if user accounts/§7's provisioning work lands first)
- [ ] Add Storybook coverage confirming at least one migrated component renders correctly in both LTR and RTL (per `apps/web/AGENTS.md`'s Storybook requirements, this isn't a new component but is a new cross-cutting rendering mode worth checking visually)
- [ ] Write a decision record (`AGENTS.md` § Decision Records) for the i18n library choice, the RTL mechanism, and the rejected alternatives
