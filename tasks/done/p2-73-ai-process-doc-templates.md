## 73. Templates for design docs and task sections (`doc-templates`)

**Blocked by:** § 71, § 72
The task-section template copies the format § 71 set, and the rule that templates are used goes into `AGENTS.md` in § 72's concise style.

- [x] Decide where the templates live: `documentation/templates/`
- [x] `hld.md` and `lld.md` templates. Each starts with fixed `Tracked in: § N` and `Status: draft | approved` lines and ends with a "Verified by" section
- [x] Task-section template in the format § 71 set: the file name, the heading and the "Blocked by" line
- [x] Bring the existing design docs in line: `documentation/techDesign/task-list-delete/lld.md` has no "Tracked in" line (it should point to § 29), and the status is written differently across the others
- [x] Rule in `AGENTS.md` (§ 72): a new design doc or task section starts as a copy of its template

**Verified by:** a grep shows every design doc opens with both fixed lines in the template's form, and the user reviews the templates.
