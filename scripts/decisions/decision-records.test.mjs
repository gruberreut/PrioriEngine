import assert from "node:assert/strict";
import { test } from "node:test";
import { formatDecisionIndex } from "./decision-index.mjs";
import { parseDecisions } from "./decision-records.mjs";

const SHARED_FILE = "documentation/decisions/0001-use-ids.md";
const WEB_FILE = "apps/web/decisions/0002-use-tokens.md";

const recordText = ({ number = "0001", opening = {}, sections = ["Context", "Decision", "Consequences", "Alternatives rejected"] } = {}) => {
  const fields = { "Status:": "Accepted", "Date:": "2026-12-28", "Affects:": "api, web", "Enforced by:": "nothing", "**Summary:**": "One line.", ...opening };
  const openingLines = Object.entries(fields).filter(([, value]) => value !== undefined).map(([label, value]) => `${label} ${value}`);
  return [`# ${number}. A title`, ...openingLines, ...sections.map((name) => `## ${name}\n\nText.`)].join("\n\n");
};
const sharedRecord = (opening) => ({ file: SHARED_FILE, text: recordText({ opening }) });
const webRecord = (opening) => ({ file: WEB_FILE, text: recordText({ number: "0002", opening: { "Affects:": undefined, ...opening } }) });
const problemsIn = (...files) => parseDecisions(files).problems;
const assertOneProblem = (files, expected) => {
  const problems = problemsIn(...files);
  assert.equal(problems.length, 1, problems.join("\n"));
  assert.match(problems[0], expected);
};

test("accepts a shared record, a part's record, and every status", () => {
  assert.deepEqual(problemsIn(sharedRecord(), webRecord()), []);
  assert.deepEqual(problemsIn(sharedRecord({ "Status:": "Superseded by 0002" }), webRecord({ "Status:": "Retired" })), []);
  assert.deepEqual(problemsIn(sharedRecord({ "Affects:": "process" })), []);
});

test("reports a missing or unreadable opening line", () => {
  for (const status of [undefined, "Proposed", "Superseded", "accepted"]) assertOneProblem([sharedRecord({ "Status:": status })], /"Status: Accepted"/);
  for (const date of [undefined, "28 December", "2026-02-30"]) assertOneProblem([sharedRecord({ "Date:": date })], /"Date: YYYY-MM-DD"/);
  for (const enforcedBy of [undefined, ""]) assertOneProblem([sharedRecord({ "Enforced by:": enforcedBy })], /Enforced by/);
  for (const summary of [undefined, ""]) assertOneProblem([sharedRecord({ "**Summary:**": summary })], /Summary/);
  for (const affects of [undefined, "", "mobile", "api web"]) assertOneProblem([sharedRecord({ "Affects:": affects })], /"Affects: "/);
});

test("reports an Affects line in a part's folder", () => {
  assertOneProblem([webRecord({ "Affects:": "web" })], /already says "web"/);
});

test("reports missing, reordered, extra and empty sections, and leftover template comments", () => {
  for (const sections of [["Context"], ["Decision", "Context", "Consequences", "Alternatives rejected"], ["Context", "Decision", "Consequences", "Alternatives rejected", "Links"]]) {
    assertOneProblem([{ file: SHARED_FILE, text: recordText({ sections }) }], /sections aren't exactly/);
  }
  assertOneProblem([{ file: SHARED_FILE, text: recordText().replace("## Decision\n\nText.", "## Decision\n") }], /"## Decision" is empty/);
  assertOneProblem([{ file: SHARED_FILE, text: `${recordText()}\n<!-- note -->` }], /comment from the template/);
});

test("reports a placeholder left from the template", () => {
  assertOneProblem([{ file: SHARED_FILE, text: recordText().replace("A title", "<Title>") }], /placeholder/);
  assertOneProblem([sharedRecord({ "Enforced by:": '<the lint rule, or "nothing">' })], /placeholder/);
  assertOneProblem([sharedRecord({ "**Summary:**": "<One line.>" })], /placeholder/);
  assert.deepEqual(problemsIn(sharedRecord({ "**Summary:**": "Name records `<NNNN>-<slug>.md`." })), []);
});

test("ignores headings and comments shown as code", () => {
  const withDecision = (body) => ({ file: SHARED_FILE, text: recordText().replace("## Decision\n\nText.", `## Decision\n\n${body}`) });
  assert.deepEqual(problemsIn(withDecision("```markdown\n## Example\n<!-- note -->\n```")), []);
  assert.deepEqual(problemsIn(withDecision("````\n```\n## Example\n```\n````")), []);
  assert.deepEqual(problemsIn(withDecision("Delete the `<!-- -->` comments.")), []);
  assertOneProblem([withDecision("```\ncode\n```\n\n## Extra\n\nText.")], /sections aren't exactly/);
});

test("reports a heading that doesn't match the file, a bad file name and a nested file", () => {
  assertOneProblem([{ file: SHARED_FILE, text: recordText({ number: "0009" }) }], /first line isn't "# 0001\./);
  for (const file of ["documentation/decisions/1-use-ids.md", "documentation/decisions/notes.md", "documentation/decisions/old/0001-use-ids.md"]) {
    assertOneProblem([{ file, text: recordText() }], /isn't named NNNN-<slug>\.md/);
  }
});

test("reports a number used in two folders", () => {
  assertOneProblem([sharedRecord(), { file: "apps/web/decisions/0001-other.md", text: recordText({ opening: { "Affects:": undefined } }) }], /0001 is used more than once/);
});

test("reports a superseding record that doesn't exist or isn't later", () => {
  assertOneProblem([sharedRecord({ "Status:": "Superseded by 0007" })], /superseded by 0007, which doesn't exist/);
  assertOneProblem([sharedRecord(), webRecord({ "Status:": "Superseded by 0001" })], /isn't a later decision/);
  assertOneProblem([sharedRecord({ "Status:": "Superseded by 0001" })], /isn't a later decision/);
});

test("the index shows an area's own records and the shared ones that affect it, in number order", () => {
  const { decisions } = parseDecisions([webRecord(), sharedRecord()]);
  const numbersIn = (index) => [...index.matchAll(/^ {2}(\d{4}) /gm)].map(([, number]) => number);
  assert.deepEqual(numbersIn(formatDecisionIndex(decisions)), ["0001", "0002"]);
  assert.deepEqual(numbersIn(formatDecisionIndex(decisions, { area: "web" })), ["0001", "0002"]);
  assert.deepEqual(numbersIn(formatDecisionIndex(decisions, { area: "api" })), ["0001"]);
  assert.deepEqual(numbersIn(formatDecisionIndex(decisions, { area: "engine" })), []);
  assert.match(formatDecisionIndex(decisions, { area: "api" }), /0001 A title \(Accepted\)\n +documentation\/decisions\/0001-use-ids\.md\n +One line\./);
});
