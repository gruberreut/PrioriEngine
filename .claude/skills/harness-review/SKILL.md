---
name: harness-review
description: Review this repo's agent harness — the rule files (root and area CLAUDE.md files, AGENTS.md), the user's project memory, skills, guidelines/ and decision records, and the sensors that enforce them (lint, hooks, CI, tests, the GitHub ruleset) — and list recommended changes for the user to decide on: move rules into automatic checks, shrink, merge, fix or drop them. Changes nothing itself. Use when the user types /harness-review, asks for a harness review, or /finish-pr says one is due.
---

# Harness review

Every agent slip adds a guide (a written rule) or a sensor (a lint rule, test, hook, CI check or ruleset), and nothing removes them. This review keeps the harness from only growing, and above all keeps the context loaded into every session small. The decision is in `documentation/PROCESS.md` § Documentation.

**This skill only reads and recommends.** Don't edit, commit, push or open a PR during the review. The user decides on each recommendation, and the accepted ones land as a normal PR (step 5).

## 1. Inputs

Read `.claude/skills/harness-review/context-size.md` first. The window starts when the review PR named in its last review row (the last one whose "After" is `baseline` or `review PR #N`) merged, so the previous review's own PRs aren't counted again (if its "After" is `baseline`, no review has run yet: use the last 30 days). Its rows show whether the initial context is shrinking.

Collect:

- **Always-loaded context:** the root `CLAUDE.md`, `AGENTS.md` (imported by it), and the user's project memory index `~/.claude/projects/<project>/memory/MEMORY.md`. The memory files the index points to are loaded when recalled.
- **Area guides:** `apps/web/AGENTS.md`, `apps/api/AGENTS.md`, `packages/engine/AGENTS.md`, each imported by the `CLAUDE.md` next to it (loaded only when working in that folder).
- **Other guides:** `.claude/skills/*/SKILL.md`, `guidelines/*.md`, `apps/web/guidelines/*.md`, the process decision records (`node scripts/decisions/decision-index.mjs --area process`), `documentation/PROCESS.md`, `.github/pull_request_template.md`.
- **Sensors:** `.claude/settings.json` and `.claude/hooks/`, `.github/workflows/`, `apps/web/eslint.config.js`, `apps/web/.stylelintrc.json`, the `typecheck`/`test`/`lint` scripts in each `package.json`, `.npmrc`, and the GitHub ruleset on `main` (`gh api repos/{owner}/{repo}/rulesets`, then each ruleset by id).
- **PRs merged in the window:** `gh pr list --state merged --search "merged:>$(gh pr view <N> --json mergedAt --jq .mergedAt)" --limit 100 --json number,title,mergedAt,body`, with `<N>` from the last review row's "review PR #N". If that PR's `mergedAt` is empty (not merged, or the number is wrong), stop and tell the user rather than guess the window.

**Measure the initial context** with `wc -w` on the three always-loaded files, and on the `description` line of each `.claude/skills/*/SKILL.md`, which every session loads too. The budget is **1,500 words** for `CLAUDE.md` and `AGENTS.md` together; `MEMORY.md` is reported next to it, and the three together are the initial context. The skill descriptions are reported separately, so that the total stays comparable with earlier rows.

## 2. Checks

Run them all. Every finding needs a file and line range (for a skipped step, where the step is written); a finding without a location isn't a recommendation.

1. **Size.** The starting size against the budget, and the area guides' sizes for context. Then review the root `CLAUDE.md` and `AGENTS.md` section by section, and recommend one of these for each section that isn't already lean:
   - **delete**: it's no longer true, or a sensor enforces it and the sensor's message explains the fix;
   - **automatic check**: as in check 2;
   - **move on demand**: it applies only to one area or one moment, such as a procedure used when archiving or finishing a PR. It goes to an area `AGENTS.md`, a skill or a linked doc, with a one-line pointer if one is needed;
   - **shorten**: it holds reasoning that belongs in a decision record, examples beyond the ones a rule needs to be unambiguous, or more than one rule per bullet.

   Each recommendation gives the file, the line range and the estimated words saved, and the review totals the savings against the 1,500-word budget.
2. **Rules that could be automatic checks.** Go through every rule in the always-loaded files and the area guides, one by one, and sort it:
   - **Already checked** by a sensor. First confirm that CI or a hook really runs it, and on which files: a guide has said "enforced" about a check CI didn't run, and about one that skipped some files. Then recommend shrinking the prose (step 3's balance rule says how far).
   - **Cheap to check:** a script, lint rule, test, hook, CI step, ruleset setting or `/finish-pr` audit could check it deterministically. Recommend the sensor, where it runs, and how short the rule becomes once it runs.
   - **Needs judgment** (design choices, naming quality, when to ask the user): leave it, unless another check finds a problem with it.
3. **Rules the agent keeps breaking.** Read the "How AI was used" section of each PR in the window. A correction by the user, or a slip the agent caught, that matches an existing rule is a breach. Recommend a sensor for a rule broken more than once, or once when the breach is costly and a check is cheap. A breach that an existing step already catches before the push (e.g. `/code-review`) is reported, not turned into a new sensor. Lines tagged `→ check:` or `→ guide:` were fixed when the feedback was given (`learn-from-feedback` skill): skip them, unless the same principle is corrected again after the fix landed, which means the fix didn't work: report that. Lines tagged `→ rule:` are breaches with nothing added: count them like any breach. Report untagged corrections as gaps in that skill, but only in PRs merged after the one that added it (`git log --diff-filter=A -- .claude/skills/learn-from-feedback/SKILL.md`).
4. **Duplicates and contradictions** between all the guides above, memory included. A rule stated in two places: recommend one home and a pointer from the other. Two statements that disagree: quote both and say which matches the code. Also look for a decision's reasoning repeated outside its record: other documents link to it.
5. **Rules in memory.** Memory holds one note, which says that nothing else goes there. Any other note, a project rule or a preference about working with the agent, belongs in a repo file, where every tool and every machine sees it and `/code-review` can check against it: recommend moving it (or deleting it, when the repo already says it).
6. **Stale references.** CI checks that backticked paths exist (`scripts/check-doc-paths.mjs`), but a shortened path passes if any file has that name, so check that the ones a rule relies on (e.g. `contexts.ts`) still name the file meant. It also checks that a `§ Section` pointer names a real heading, but not that the section still holds the rule it's cited for: check that by reading it. It doesn't read the memory files: check by hand their backticked paths, and that each `[[link]]` names a note that exists. Task sections are cited by number alone (`§ N`), so flag a reference that names a task file, except `tasks/TASKS-DONE.md`. Check functions, files or patterns a rule names against the code (`grep -rn`).
7. **One-off rules.** A rule that names a single incident, PR or commit as its reason, where nothing in the window shows the problem again: recommend dropping it, since git keeps the history. Don't recommend dropping a rule only because it hasn't been broken: an unbroken rule may be working.
8. **Skipped steps.** List each skill and process step that left no trace in the PRs or sessions since the last review, and recommend a prompt, a visible result, or removing it. Include decision records: list each merged PR that made a decision which passes the test in `AGENTS.md` § Decision Records but added no record.

**Check memory notes against the code, not only the repo's docs.** A note that looks like a duplicate may hold a rule the repo lacks, and a note that looks like a missing rule may be out of date (both happened in the first review).

**Estimate a pointer honestly.** A one-line pointer that names a file can cost as many words as the examples it replaces; the savings come from dropping explanation and procedure, and from memory.

**Don't recommend** checks on the product name or asset names: the name isn't decided yet (`AGENTS.md` § Naming), and § 36 already plans the check for old and placeholder names.

## 3. Balance: when a rule can shrink

Moving a rule into a sensor saves context in every session, but the sensor only catches a mistake after it's made; the guide is what gets it right the first time. So:

- With a sensor in place, keep the rule as **one line** in the guide: what to do, and the sensor that checks it. Drop the explanation, examples and procedure.
- That only works when the sensor's failure message names the fix and the guide section (as the layer rules in `apps/web/eslint.config.js` do). If it doesn't, recommend improving the message in the same change.
- Keep the full guidance for rules that shape a design choice, where a rejection after the fact wastes the work (e.g. which layer owns a piece of logic). The sensor backs them up; it doesn't replace them.

## 4. Report: recommendations to decide on

Write it in the reply, not a file:

1. **Two lines of summary:** the initial context now (words, against the budget) and its trend from `context-size.md` (since the last review and since the first row, in words and percent), the number of recommendations, and their estimated total effect on the initial context. Add one line: how many checks were added from review feedback in the window (`→ check:` tags) and how many of those principles were corrected again.
2. **A numbered list of recommendations**, grouped under short headings (automatic checks, duplicates, memory, stale references, size), most valuable first. Each one says, in a few lines:
   - what changes and where (file and lines);
   - why, in plain words: describe a task section by what it's about, with its number only in parentheses;
   - effort: small (minutes), medium (an hour), large (needs its own task section, which is all the review PR does with it);
   - its estimated effect on the initial context, in words (e.g. "−120 words from `CLAUDE.md`"), or "none" when it changes only files loaded on demand;
   - **your recommendation**: yes, no, or optional, with the reason.
3. **One line per check that found nothing**, so a clean check is visibly not a skipped one.
4. **Changes to this skill** the run exposed (gaps, false positives), listed separately.

Then ask the user to decide on each item, or to discuss them one at a time.

## 5. After the decisions

Applying them is a normal change under `AGENTS.md` § Branch Workflow, on its own branch (e.g. `chore/harness-review-YYYY-MM`). Its PR:

- applies each accepted recommendation as its own commit, and measures the initial context after each one, so every item's real effect is known (memory changes are made directly, since memory isn't in the repo, and measured the same way);
- files a task section for each accepted large one;
- updates this skill from the run: accepted changes to it, and any decision of the user's that's a lasting preference about what to recommend (like the name rule in § 2), written into the skill's own text. A rejection that isn't a lasting preference is only listed in the PR;
- adds one row to `context-size.md`, measured after all the changes, with today's date and `review PR #N` in "After".

**Then report the real impact**, in the reply and at the top of the PR description: for each applied item, its estimated and its measured change in words; the initial context before → after this review, in words and percent; the change since the first row of `context-size.md`; and how many rules moved into automatic checks.
