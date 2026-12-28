# 0002. Every change goes through a PR

Status: Accepted

Date: 2026-10-19

Affects: process

Enforced by: the GitHub ruleset "main: PR checks required"

**Summary:** Every change reaches `main` through a PR from a short-lived branch, which the user reviews and merges, even with one contributor.

## Context

Local commits accumulated on `main` and were pushed in batches. One push could publish several older commits along with the intended change, and nothing recorded how a change was planned or reviewed.

## Decision

Every change reaches `main` through a GitHub PR from a short-lived branch. The user reviews and merges it on GitHub. The agent never merges.

## Consequences

- The PR, filled in from `.github/pull_request_template.md`, is a reviewable record that links the plan, the implementation and the review.
- Each change takes more steps than a direct push, which is noticeable on a project with one contributor.

## Alternatives rejected

- **Fast-forward merges pushed straight to `main`:** less ceremony for a solo project, but they leave no review record.
