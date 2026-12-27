import assert from "node:assert/strict";
import { test } from "node:test";
import { findDesignDocProblems } from "./check-design-docs.mjs";

const SECTION_NUMBERS = new Set(["30", "56", "10.11"]);

const problemsIn = (openingLines, file = "topic/hld.md") =>
  findDesignDocProblems([{ file, text: `# Title\n\n${openingLines}\n\n## Context\n` }], SECTION_NUMBERS);

test("accepts one or several sections, bugs included, and both statuses", () => {
  assert.deepEqual(problemsIn("Tracked in: § 56\n\nStatus: draft"), []);
  assert.deepEqual(problemsIn("Tracked in: § 56, § 30\n\nStatus: approved", "topic/lld.md"), []);
  assert.deepEqual(problemsIn("Tracked in: § 56, § 10.11\n\nStatus: draft"), []);
});

test("reports a section that doesn't exist", () => {
  assert.deepEqual(problemsIn("Tracked in: § 10.99\n\nStatus: draft"), ["topic/hld.md: tracked in § 10.99, which doesn't exist"]);
  assert.deepEqual(problemsIn("Tracked in: § 56, § 99\n\nStatus: draft"), ["topic/hld.md: tracked in § 99, which doesn't exist"]);
});

test("reports a missing or differently written line", () => {
  for (const trackedIn of ["Tracked in task § 56.", "Tracked in: § <N>", "Tracked in: § 56 and § 30"]) {
    assert.match(problemsIn(`${trackedIn}\n\nStatus: draft`).join("\n"), /^topic\/hld\.md: line 3 isn't [^\n]*$/);
  }
  for (const status of ["Status: done", "Status: approved (user)", ""]) {
    assert.match(problemsIn(`Tracked in: § 56\n\n${status}`).join("\n"), /^topic\/hld\.md: line 5 isn't [^\n]*$/);
  }
  assert.equal(findDesignDocProblems([{ file: "topic/hld.md", text: "" }], SECTION_NUMBERS).length, 2);
});

test("reports a design doc with another name", () => {
  assert.match(problemsIn("Tracked in: § 56\n\nStatus: draft", "topic/design.md").join("\n"), /<topic>\/hld\.md/);
});
