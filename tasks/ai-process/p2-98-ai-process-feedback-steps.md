## 98. Make sure review feedback goes through its steps (`feedback-steps`)

Found when the user asked whether the learn-from-feedback process (§ 95) was happening. PRs #54–#61 tag nearly every correction with an outcome, but no session after § 95 ran the skill, and no user correction led to an automatic check. The principle, the search for an existing rule and the choice of a check were skipped, because nothing prompted the agent and nothing showed the user that they were missing.

- [x] The commit reminder hook also asks whether the user's feedback went through the skill (`.claude/hooks/remind-at-commit.sh`, renamed from `remind-tasks.sh`)
- [x] `/finish-pr` shows the user every correction with its principle, what already covers it and the guard chosen, before `/code-review`
- [x] `→ guide:` counts only for a guide that prevents the same mistake elsewhere; the fix itself is `→ one-off`
- [x] CI checks the "Tracked in" and "Status" lines of the design docs (`scripts/check-design-docs.mjs`), the check that § 73 had ruled out without asking the user
- [x] `/harness-review` looks for skills and process steps that left no trace, so that another skipped step is found the same way
- [ ] After the next three PRs that change `apps/web`, `apps/api` or `packages/engine`, look at each one: did the user see the feedback table, and did a correction that a check could catch get one? If not, decide on something stronger with the user. Then archive this section

**Verified by:** those three PRs, and the next harness review's count of checks added from feedback.
