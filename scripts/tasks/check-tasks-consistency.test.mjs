import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { findTaskProblems } from "./check-tasks-consistency.mjs";
import { readTaskFiles } from "./task-sections.mjs";

const CONSISTENT_FILES = {
  "TASKS-DONE.md": "# Completed Tasks\n\n## 1. Old (`old`)\n\n## 10. Known Bugs\n\n### 10.1 Old bug\n",
  "bug/p2-10.12-bug-missing-context.md": "### 10.12 Missing context\n\n- [ ] Fix\n",
  "tech/p1-76-tech-verify-app.md": "## 76. Verify the app (`verify-app`)\n\n- [x] One\n- [ ] Two\n",
  "feature/p3-15-feature-offline-sync.md": "## 15. Offline sync\n\n**Blocked by:** § 76, § 10.1\nThe app check and the old bug come first.\n\nNo items yet.\n",
  "done/56-tech-data-store.md": "## 56. Data store\n\nType: tech\n\n**Blocked by:** § 1 (old free-form line)\n\n- [x] One\n",
  "done/p2-71-ai-process-task-dirs.md": "## 71. Task dirs\n\n- [x] One\n",
};

const problemsWith = (changedFiles) =>
  findTaskProblems(Object.entries({ ...CONSISTENT_FILES, ...changedFiles }).map(([file, text]) => ({ file, text })));

function assertOnlyProblem(changedFiles, expected) {
  const problems = problemsWith(changedFiles);
  assert.equal(problems.length, 1, problems.join("\n"));
  assert.match(problems[0], expected);
}

test("accepts consistent files, with both name forms in done/ and a placeholder with no items", () => {
  assert.deepEqual(problemsWith({}), []);
});

test("reports a number used twice, in done/ and in the closed archive too", () => {
  assertOnlyProblem({ "tech/p2-15-tech-other.md": "## 15. Other\n\n- [ ] One\n" }, /§ 15 is used more than once/);
  assertOnlyProblem({ "tech/p2-56-tech-other.md": "## 56. Other\n\n- [ ] One\n" }, /§ 56 is used more than once/);
  assertOnlyProblem({ "bug/p2-10.1-bug-other.md": "### 10.1 Other\n\n- [ ] One\n" }, /§ 10\.1 is used more than once/);
});

test("reports a file name that doesn't follow the format", () => {
  for (const name of ["80-tech-no-priority.md", "p4-80-tech-slug.md", "p2-80-tech.md", "p2-80-chore-slug.md", "notes.txt", "sub/p2-80-tech-slug.md"]) {
    assertOnlyProblem({ [`tech/${name}`]: "## 80. Title\n\n- [ ] One\n" }, /the file name isn't/);
  }
});

test("reports a file in the wrong directory", () => {
  assertOnlyProblem({ "tech/p2-80-feature-slug.md": "## 80. Title\n\n- [ ] One\n" }, /can't be in tech\//);
});

test("reports a bug without a 10.N number, and a 10.N number on anything else", () => {
  assertOnlyProblem({ "bug/p2-80-bug-slug.md": "## 80. Title\n\n- [ ] One\n" }, /numbered 10\.N/);
  assertOnlyProblem({ "tech/p2-10.80-tech-slug.md": "### 10.80 Title\n\n- [ ] One\n" }, /numbered 10\.N/);
});

test("reports a heading that doesn't match the file name, and a second section in a file", () => {
  assertOnlyProblem({ "tech/p2-80-tech-slug.md": "## 81. Title\n\n- [ ] One\n" }, /isn't the heading of § 80/);
  assertOnlyProblem({ "tech/p2-80-tech-slug.md": "## 80. Title\n\n- [ ] One\n\n## 81. Second\n" }, /also holds § 81/);
});

test("reports a Type line in done/ that contradicts the file name", () => {
  assertOnlyProblem({ "done/57-tech-pages.md": "## 57. Pages\n\nType: feature\n\n- [x] One\n" }, /"Type: feature" doesn't match/);
});

test("reports a fully ticked section outside done/", () => {
  assertOnlyProblem({ "tech/p2-80-tech-slug.md": "## 80. Title\n\n- [x] One\n  - [X] Two\n" }, /every item is ticked/);
});

test("counts items written with any list marker", () => {
  assert.deepEqual(problemsWith({ "tech/p2-80-tech-slug.md": "## 80. Title\n\n- [x] One\n* [ ] Two\n" }), []);
  assert.deepEqual(problemsWith({ "tech/p2-80-tech-slug.md": "## 80. Title\n\n- [x] One\n1. [ ] Two\n" }), []);
});

test("reports an item whose checkbox it can't read", () => {
  for (const item of ["- [] Two", "-[ ] Two", "- [ x] Two"]) {
    assertOnlyProblem({ "tech/p2-80-tech-slug.md": `## 80. Title\n\n- [ ] One\n${item}\n` }, /can't read/);
  }
});

test("reports a section archived with open items", () => {
  assertOnlyProblem({ "done/p2-80-tech-slug.md": "## 80. Title\n\n- [x] One\n- [ ] Two\n" }, /archived with open items/);
});

test("reports a file outside the task directories", () => {
  assertOnlyProblem({ "features/p2-80-feature-slug.md": "## 80. Title\n\n- [ ] One\n" }, /isn't in one of the task directories/);
  assertOnlyProblem({ "p2-80-tech-slug.md": "## 80. Title\n\n- [ ] One\n" }, /isn't in one of the task directories/);
});

test("reports sections that block each other, or themselves", () => {
  const blockedBy = (number, target) => `## ${number}. Title\n\n**Blocked by:** § ${target}\nWhy it waits.\n\n- [ ] One\n`;
  assertOnlyProblem({ "tech/p2-80-tech-a.md": blockedBy(80, 80) }, /§ 80 is blocked by § 80,/);
  assertOnlyProblem(
    { "tech/p2-80-tech-a.md": blockedBy(80, 81), "tech/p2-81-tech-b.md": blockedBy(81, 82), "tech/p2-82-tech-c.md": blockedBy(82, 81) },
    /^§ 81 is blocked by § 82 is blocked by § 81,/,
  );
});

test("reports a blocker that doesn't exist", () => {
  assertOnlyProblem({ "tech/p2-80-tech-slug.md": "## 80. Title\n\n**Blocked by:** § 76, § 99\nWhy it waits.\n\n- [ ] One\n" }, /blocked by § 99/);
});

test("reports a Blocked by line it can't read", () => {
  for (const line of ["**Blocked by:** § 76 (the app check)", "**Blocked by:** §76", "Blocked by: § 76", "**Blocked by:** the design", "- **Blocked by:** § 76", "- [ ] Blocked by § 76", "> **Blocked by:** § 76"]) {
    assertOnlyProblem({ "tech/p2-80-tech-slug.md": `## 80. Title\n\n${line}\n\n- [ ] One\n` }, /can't read/);
  }
});

test("reports a Blocked by line with no explanation on the next line", () => {
  const blocked = (afterBlockedBy) => ({ "tech/p2-80-tech-slug.md": `## 80. Title\n\n**Blocked by:** § 76\n${afterBlockedBy}` });
  assert.deepEqual(problemsWith(blocked("The app check settles the data first.\n\n- [ ] One\n")), []);
  for (const afterBlockedBy of ["\nWhy, after a blank line.\n", "- [ ] One\n", "**Not before:** 2027-02-01\n", "<!-- Why it must wait. -->\n", ""]) {
    assertOnlyProblem(blocked(afterBlockedBy), /has no explanation/);
  }
});

test("reports a Not before line it can't read", () => {
  const dated = (line) => ({ "tech/p1-80-tech-slug.md": `## 80. Title\n\n${line}\n\n- [ ] One\n` });
  assert.deepEqual(problemsWith(dated("**Not before:** 2027-02-01")), []);
  for (const line of ["**Not before:** 2027-02", "**Not before:** 2027-02-30", "Not before: 2027-02-01", "- **Not before:** 2027-02-01"]) {
    assertOnlyProblem(dated(line), /can't read/);
  }
});

test("reads every file from disk except the README and hidden files", (t) => {
  const tasksDir = mkdtempSync(path.join(tmpdir(), "task-files-"));
  t.after(() => rmSync(tasksDir, { recursive: true }));
  mkdirSync(path.join(tasksDir, "tech"));
  writeFileSync(path.join(tasksDir, "TASKS-DONE.md"), "");
  writeFileSync(path.join(tasksDir, "README.md"), "");
  writeFileSync(path.join(tasksDir, "tech/.DS_Store"), "");
  writeFileSync(path.join(tasksDir, "tech/p2-80-tech-slug.md"), "## 80. Title\n");
  assert.deepEqual(readTaskFiles(tasksDir), [
    { file: "TASKS-DONE.md", text: "" },
    { file: "tech/p2-80-tech-slug.md", text: "## 80. Title\n" },
  ]);
});
