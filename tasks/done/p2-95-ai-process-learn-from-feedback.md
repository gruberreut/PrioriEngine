## 95. Turn review feedback into a principle and a guard (`learn-from-feedback`)

When the user's review feedback asks for a change, the agent fixes it and also prevents a repeat: it states the principle, checks what already covers it, and adds the cheapest fix. Decision: `documentation/PROCESS.md` § Documentation.

- [x] Skill `.claude/skills/learn-from-feedback/SKILL.md`: the four steps, the cost order (check → on-demand guide → always-loaded files), the design-choice exception, the grep-only coverage check, and the approval rule (a cheap check without asking, a costly check or any guide with approval)
- [x] `AGENTS.md`: a clause on the approval line allowing cheap checks added under the skill
- [x] `.github/pull_request_template.md`: each correction or slip ends with its outcome tag
- [x] `.claude/skills/finish-pr/SKILL.md`: an audit step for untagged corrections
- [x] `.claude/skills/harness-review/SKILL.md` check 3: skip tagged corrections, report a principle corrected again after its fix, count checks added from feedback in the summary
- [x] Record the decision and the rejected alternatives in `documentation/PROCESS.md` § Documentation

**Verified by:** the next PR with review feedback has each correction tagged with its outcome, any check added from it is named in the agent's reply when it was added, and `/finish-pr` flags a correction without a tag.
