## 99. Move the architecture decisions into ADRs (`migrate-architecture-decisions`)

§ 88 builds the Architecture Decision Record (ADR) system and moves two process decisions. The architecture decisions still mix their reasoning into `documentation/ARCHITECTURE.md` and the design docs. This section moves the first three. The others move when they're next touched.

**Blocked by:** § 86, § 88
§ 86 splits `ARCHITECTURE.md` into smaller pages, which the reasoning is easier to take out of. § 88 creates the folder, template and rules the ADRs follow.

- [ ] TanStack Query for server data: an ADR replaces the reasoning in the architecture's Frontend section and in `documentation/techDesign/client-data-store/hld.md`, which link to it
- [ ] Client-generated ids: the same, in the same two places
- [ ] The three-layer design tokens: the same, in the architecture's Frontend section
- [ ] Update the rule from § 88 that says where old decisions are, so it says that the remaining ones move when they're next touched

**Verified by:** the index lists the three ADRs, and each decision's old location links to its ADR instead of repeating its reasoning.
