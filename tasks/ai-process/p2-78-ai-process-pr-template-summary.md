## 78. PR template: running-app check and a short summary (`pr-template-summary`)

Found by an external review of the § 56 / § 69 work: PRs #22 and #23 each mention in passing that they weren't tried in the running app, which is easy to miss (§ 76 does that check now).

- [x] "How I verified it" gets a required line: "Tried in the running app: yes / no, and why not", so skipping it is a visible decision
- [x] A finishing step in `.claude/skills/finish-pr/SKILL.md` § 1a, between `/code-review` and the push: for a PR that changes `apps/web`, or API behaviour the UI shows, the agent runs the app (the `/run` skill or Claude in Chrome), goes through the changed flows at a phone and a desktop width, and reports what it checked, with screenshots where layout changed. The result goes in the "Tried in the running app" line; "no, because…" stays allowed (e.g. a docs-only PR). The user's review on GitHub stays the final check, and Storybook review stays the user's own
- [x] Every PR description opens with a 2–3 line summary (what changed, how it was verified, known gaps), with the detail below
- [x] Update `.github/pull_request_template.md` and `.claude/skills/finish-pr/SKILL.md` (§ 1a step 6, and its audit of the template's sections)
- [x] Record the decision in `documentation/PROCESS.md` (§ Branch and PR workflow)
- [ ] Check it on the next web PR: its "Tried in the running app" line names the flows the agent checked, and `/finish-pr` flags a description without the summary or that line. Then archive this section

**Verified by:** the next PR opened after this one has the summary and the running-app line, the next web PR's line names the flows the agent checked in the running app, and `/finish-pr` flags a description without them.
