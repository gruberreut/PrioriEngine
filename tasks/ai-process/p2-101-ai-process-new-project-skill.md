## 101. Take over the improved process files from the project setup skill (`new-project-skill`)

The skill that sets up new projects with this process is designed and built in its own repo, [project-setup](https://github.com/gruberreut/project-setup). It started from copies of this repo's process files and improves them. Once they're ready, this repo takes them over, so that both use the same ones and the skill can add a part here.

It waits for the skill's scripts and hooks to be built and tried on its throwaway projects. Check the state of that repo first.

- [ ] Replace the scripts for tasks, decision records, design docs and doc paths with the skill's versions, which read this repo's parts, folders and exceptions from one settings file
- [ ] Replace the blocking hooks in `.claude/hooks/` with the skill's git hooks, so that they also cover commits made by hand or by other tools, and check the branch being pushed rather than the current one. Keep the commit reminder, which blocks nothing, in Claude Code. Add a decision record, and update every live reference (`git grep -n "claude/hooks" -- ':!tasks/done'`)
- [ ] Add what keeps the two in step: the list of copied files, the feedback skill's question about whether an improvement helps any project, and the harness review's comparison with the skill

**Verified by:** the checks give the same results on this repo as before, each hook blocks when it should outside Claude Code too, and the harness review's comparison lists no unexplained difference.
