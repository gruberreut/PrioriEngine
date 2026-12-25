import assert from "node:assert/strict";
import { test } from "node:test";
import { parseTaskSections } from "./task-sections.mjs";
import { formatTaskIndex } from "./task-index.mjs";

const TODAY = "2027-01-15";
const OPEN_ITEM = "\n- [ ] One\n";
const blockedBy = (...numbers) => `\n**Blocked by:** ${numbers.map((number) => `§ ${number}`).join(", ")}\nWhy it waits.\n${OPEN_ITEM}`;

/** @param bodies file name without its extension → the text after the heading */
function indexOf(bodies, options) {
  const taskFiles = Object.entries(bodies).map(([name, body]) => {
    const number = name.match(/(?:\/|p\d-)(\d[\d.]*)-/)[1];
    const heading = number.startsWith("10.") ? `### ${number} Title` : `## ${number}. Title`;
    return { file: `${name}.md`, text: `${heading}\n${body}` };
  });
  const { sections, problems } = parseTaskSections(taskFiles);
  assert.deepEqual(problems, []);
  return formatTaskIndex(sections, { today: TODAY, ...options });
}

const shownNumbers = (output) => [...output.matchAll(/^ {2}p\d § ([\d.]+)/gm)].map(([, number]) => number);

test("shows a section's priority, title, open items, blockers and file", () => {
  const { sections } = parseTaskSections([
    { file: "TASKS-DONE.md", text: "## 1. Old\n" },
    { file: "tech/p1-76-tech-verify.md", text: "## 76. Verify (`verify`)\n\n- [x] One\n- [ ] Two\n" },
    { file: "tech/p2-80-tech-other.md", text: `## 80. Other\n${blockedBy(76, 1)}` },
  ]);
  assert.equal(
    formatTaskIndex(sections, { today: TODAY }),
    [
      "bug: 0 open, 0 ready to start",
      "ai-process: 0 open, 0 ready to start",
      "tech: 2 open, 1 ready to start",
      "  p1 § 76 Verify (1/2 open)",
      "     tasks/tech/p1-76-tech-verify.md",
      "  p2 § 80 Other (1/1 open; blocked by: § 76 open, § 1 done)",
      "     tasks/tech/p2-80-tech-other.md",
    ].join("\n"),
  );
});

test("orders by priority, then by number, with 10.9 before 10.12", () => {
  const output = indexOf({
    "bug/p2-10.12-bug-a": OPEN_ITEM,
    "bug/p2-10.9-bug-b": OPEN_ITEM,
    "bug/p3-10.1-bug-c": OPEN_ITEM,
    "bug/p1-10.20-bug-d": OPEN_ITEM,
  });
  assert.deepEqual(shownNumbers(output), ["10.20", "10.9", "10.12", "10.1"]);
});

test("stops at the first category with a ready section, and goes past a fully blocked one", () => {
  const output = indexOf({
    "bug/p1-10.12-bug-a": blockedBy(50),
    "tech/p2-50-tech-b": OPEN_ITEM,
    "feature/p1-60-feature-c": OPEN_ITEM,
  });
  assert.deepEqual(shownNumbers(output), ["10.12", "50"]);
});

test("the limit counts ready sections, so blocked ones never hide the work", () => {
  const bodies = {
    "tech/p1-20-tech-a": blockedBy(22),
    "tech/p1-21-tech-b": blockedBy(22),
    "tech/p1-22-tech-c": OPEN_ITEM,
    "tech/p2-23-tech-d": OPEN_ITEM,
    "feature/p1-30-feature-e": OPEN_ITEM,
  };
  const limited = indexOf(bodies, { limit: 1 });
  assert.deepEqual(shownNumbers(limited), ["20", "21", "22"]);
  assert.match(limited, /1 more, shown with --all/);
  assert.deepEqual(shownNumbers(indexOf(bodies, { limit: 1, showAll: true })), ["20", "21", "22", "23", "30"]);
});

test("a finished section isn't listed and doesn't block", () => {
  const output = indexOf({
    "done/56-tech-a": "\n- [x] One\n",
    "tech/p1-57-tech-b": "\n- [x] One\n",
    "tech/p2-58-tech-c": blockedBy(56, 57),
  });
  assert.deepEqual(shownNumbers(output), ["58"]);
  assert.match(output, /1 ready to start/);
});

test("a placeholder with no items is open", () => {
  assert.match(indexOf({ "feature/p3-15-feature-a": "\nDeferred.\n" }), /§ 15 Title \(no items yet\)/);
});

test("a section waiting for its date is hidden, and doesn't count as ready", () => {
  const bodies = {
    "tech/p1-91-tech-a": `\n**Not before:** 2027-02-01\n${OPEN_ITEM}`,
    "feature/p2-30-feature-b": OPEN_ITEM,
  };
  const output = indexOf(bodies);
  assert.deepEqual(shownNumbers(output), ["30"]);
  assert.match(output, /tech: 1 open, 0 ready to start\n {2}1 more, shown with --all/);
  assert.match(indexOf(bodies, { showAll: true }), /§ 91 Title \(1\/1 open; not before 2027-02-01\)/);
});

test("a section whose date has come is printed first, ahead of earlier categories", () => {
  const bodies = {
    "bug/p1-10.12-bug-a": OPEN_ITEM,
    "tech/p1-91-tech-b": `\n**Not before:** 2027-02-01\n${OPEN_ITEM}`,
  };
  const output = indexOf(bodies, { today: "2027-02-01" });
  assert.match(output, /^due now:\n {2}p1 § 91 /);
  assert.deepEqual(shownNumbers(output), ["91", "10.12"]);
});

test("a section whose date has come isn't due while another section blocks it", () => {
  const bodies = {
    "tech/p1-90-tech-a": OPEN_ITEM,
    "tech/p1-91-tech-b": `\n**Not before:** 2027-01-01\n${blockedBy(90)}`,
  };
  assert.doesNotMatch(indexOf(bodies), /due now/);
});
