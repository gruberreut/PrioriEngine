## 44. Locale settings in the Settings page (`locale-settings-page`)

Once a Settings page exists (§23) and localization is implemented (§33), give the user a way to pick their language/locale from the UI instead of a console workaround or a hardcoded default. This is the settings-page-integration half of §33's "Add a locale-switching mechanism" bullet, tracked as its own low-priority entry so it isn't lost inside that section.

**Blocked by:** § 23, § 33

The Settings page (§ 23), and the i18n library and language list (§ 33), must exist first.

- [ ] Add a locale picker control to the Settings page, listing the language set §33 confirms (European languages + Hebrew)
- [ ] Wire the picker to the i18n library's locale-switching mechanism chosen in §33
- [ ] Persist the chosen locale the same way §33 decides (localStorage today, consistent with theme preference; revisit if §7's user provisioning/accounts land first)
- [ ] Confirm switching locale in Settings correctly flips RTL layout when Hebrew is selected (per §33's RTL mechanism)

**Trigger:** §23 and §33 both need to have landed first — this is future work, not scheduled yet.
