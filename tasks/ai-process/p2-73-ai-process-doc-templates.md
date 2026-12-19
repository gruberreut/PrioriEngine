## 73. Templates for design docs and task sections (`doc-templates`)

- [ ] Decide where the templates live
- [ ] `hld.md` and `lld.md` templates. Each starts with fixed `Tracked in: <file> § N` and `Status: draft | approved` lines and ends with a "Verified by" section
- [ ] Task-section template matching § 71's header format
- [ ] Bring the existing design docs in line: `documentation/techDesign/task-list-delete/lld.md` has no "Tracked in" line (it should point to `TASKS-DONE.md` § 29), and the status is written differently across the others
- [ ] Rule in `AGENTS.md` (§ 72): a new design doc or task section starts as a copy of its template

**Verified by:** a grep shows every design doc opens with both fixed lines in the template's form, and the user reviews the templates.
