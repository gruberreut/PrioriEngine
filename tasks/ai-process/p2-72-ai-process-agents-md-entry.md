## 72. `AGENTS.md` as the tool-agnostic entry file (`agents-md-entry`)

**Blocked by:** § 71

Today `CLAUDE.md` holds every rule and `AGENTS.md` holds only the approval policies, so tools that read only `AGENTS.md` miss task tracking, the branch workflow, HLD → LLD and the decision logs.

- [ ] Move every tool-agnostic rule into `AGENTS.md`, starting with a short routing table: where things live, and what to read for which kind of task
- [ ] `CLAUDE.md` keeps `@AGENTS.md` plus Claude-only content: hooks, `/code-review`, `/finish-pr`
- [ ] Move the engine CLI flags block from `CLAUDE.md` § Commands to `packages/engine/CLAUDE.md`
- [ ] Decide how area rules reach other tools: an `AGENTS.md` per area imported by its `CLAUDE.md`, or the reverse
- [ ] Write the always-loaded files in a concise style: instructions, one rule per bullet, no reasoning (`documentation/PROCESS.md` has it), examples only where a rule is ambiguous without one
- [ ] Move procedures used at one particular moment (archiving, section numbering, the PR finishing steps) into skills or linked docs, leaving a one-line pointer in the always-loaded file
- [ ] Record the concise style in `documentation/PROCESS.md` as the rule for new always-loaded content
- [ ] Claude Code loads the same rules as before
- [ ] Record the decision in `documentation/PROCESS.md`, marking the "`AGENTS.md` is imported into `CLAUDE.md`" entry superseded where it changes

**Verified by:** the user reviews a mapping from every rule in the old `CLAUDE.md` to where it now lives (a new file, a skill or a linked doc), with the word counts of the always-loaded files before and after. The user also checks in `/memory` that a fresh Claude Code session loads the expected rule files.
