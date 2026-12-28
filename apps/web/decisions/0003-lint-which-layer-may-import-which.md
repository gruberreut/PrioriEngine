# 0003. Lint which layer may import which

Status: Accepted

Date: 2026-12-04

Enforced by: ESLint (`apps/web/eslint.config.js` § Layer rules), at commit and in CI

**Summary:** ESLint blocks imports that break the web layers; whether logic is in the right layer is a written rule, checked in review.

## Context

In a PR review, the user found that `apps/web/src/data/contexts.ts` held a constant named after the color palette and a copy of the server's `slideIndex` rule. Neither belongs in the store. The layers were a convention that nothing checked.

Two kinds of mistake are involved. Which folder imports which can be checked automatically. Whether something is a display concept or a domain rule is a judgment.

## Decision

- **ESLint enforces the import direction** between `domain/`, `data/`, `components/` and `entity/`, and keeps TanStack Query in `data/`.
- **`apps/web/AGENTS.md` § Layers says what belongs where**, for the cases lint can't decide. `/code-review` checks the branch against it before the push.

## Consequences

- An import that breaks the layers fails before the commit, with a message that names the rule.
- Misplaced logic that imports nothing forbidden still passes lint, so it depends on the review.
- `entity/` may still import from `features/` until § 66 is done.

## Alternatives rejected

- **A hook that blocks the push until a review has run:** it can't tell whether a review happened or whether its findings were dealt with, only that a command was typed.
- **Relying on the user's PR review alone:** that's where this case was caught, one step too late.
