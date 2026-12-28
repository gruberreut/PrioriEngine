## 101. A skill that sets up a new project with this process (`new-project-skill`)

The user wants to start future apps, possibly on another stack, with the process that works here: task files, decision records, design docs, branch and PR flow, feedback and harness review. A skill can ask about the project and write the stack-specific parts, which a template repo can't. No public skill found in December 2026 covers all of it: the closest, `ai-literacy-superpowers` and `harness-engineering`, are worth comparing with when designing.

Agreed with the user so far:

- A personal skill in its own repo, usable in an empty folder. It copies proven files instead of having the agent rewrite them
- Each part of the new application encapsulates its own agent guide, guidelines, architecture and decisions, so adding a part creates them together
- Built and tested in Claude Code first, but not tied to it: skill steps are written by goal, then by tool

Proposed for the first version, to settle in the HLD:

- **In:** an interview, a plan the user approves, then the setup; area guides, checks and CI for the chosen stack; blocking checks as git hooks, with the important ones repeated in CI; secret scanning; a test that each check fails when it should; the first HLD and task sections
- **Later:** running setup again to add parts, capturing corrections automatically, testing agent behaviour before and after setup, and bringing improvements into existing projects

- [ ] Write the HLD from `documentation/templates/hld.md` and get it approved. It settles the scope above, where the design doc lives once the skill has its own repo, and how improvements made in one project reach the skill
- [ ] Write the LLD and get it approved: the files copied as they are, the files with gaps to fill, the interview questions, and what each stack-specific part must cover
- [ ] Build the skill in its own repo. Its starting process decision records come from § 100, so finish that before this item
- [ ] Try it on two throwaway projects with different stacks, one of them not Node, and fix what breaks

**Verified by:** in both throwaway projects, every check fails when it should, and a first task goes from its task file to a PR by following only the files the skill created.
