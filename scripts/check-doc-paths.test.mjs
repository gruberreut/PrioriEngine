import assert from "node:assert/strict";
import { test } from "node:test";
import { findStalePaths, findStaleSections } from "./check-doc-paths.mjs";

const REPO_FILES = [
  "CLAUDE.md",
  "apps/api/CLAUDE.md",
  "apps/api/src/routes/tasks.ts",
  "scripts/tasks/next-task-number.sh",
];

const stalePathsIn = (text, file = "CLAUDE.md") =>
  findStalePaths([{ file, text }], REPO_FILES).map((stale) => stale.path);

test("accepts full, doc-relative and shortened paths that exist", () => {
  assert.deepEqual(stalePathsIn("`apps/api/src/routes/tasks.ts` `apps/api/` `routes/tasks.ts` `routes/` `tasks.ts`"), []);
  assert.deepEqual(stalePathsIn("`src/routes/tasks.ts`", "apps/api/CLAUDE.md"), []);
});

test("reports a missing path with its file and line", () => {
  assert.deepEqual(findStalePaths([{ file: "CLAUDE.md", text: "first\nsee `apps/api/gone.ts`" }], REPO_FILES), [
    { file: "CLAUDE.md", line: 2, path: "apps/api/gone.ts" },
  ]);
  assert.deepEqual(stalePathsIn("`gone.ts` `gone/` `apps/gone`"), ["gone.ts", "gone/", "apps/gone"]);
});

test("a path from the repo root must match exactly, not just the end of another path", () => {
  const repoFiles = [...REPO_FILES, "packages/apps/moved.ts"];
  assert.equal(findStalePaths([{ file: "CLAUDE.md", text: "`apps/moved.ts`" }], repoFiles).length, 1);
});

test("a shortened path matches whole folder and file names only", () => {
  assert.deepEqual(stalePathsIn("`asks.ts`"), ["asks.ts"]);
});

test("checks paths inside commands, imports and line references", () => {
  assert.deepEqual(stalePathsIn("`scripts/tasks/next-task-number.sh section` `@CLAUDE.md` `tasks.ts:12`"), []);
  assert.deepEqual(stalePathsIn("`scripts/gone.sh section` `@GONE.md` `gone.ts:12`"), ["scripts/gone.sh", "GONE.md", "gone.ts"]);
});

test("ignores placeholders, globs, git refs, routes, packages and fenced blocks", () => {
  assert.deepEqual(
    stalePathsIn("`apps/<name>.ts` `{Name}Page.tsx` `docs/*.md` `origin/main..HEAD` `GET /openapi.yaml` `@tanstack/react-query` `try/catch` `.tsx`"),
    [],
  );
  assert.deepEqual(stalePathsIn("```\n`gone.ts`\n```"), []);
});

test("ignores a name that is missing on purpose only in the doc it's listed for", () => {
  assert.deepEqual(stalePathsIn("`TASKS.md`", "documentation/PROCESS.md"), []);
  assert.deepEqual(stalePathsIn("`TASKS.md`", "CLAUDE.md"), ["TASKS.md"]);
});

test("reports a path without an extension after its top-level folder is gone", () => {
  assert.deepEqual(stalePathsIn("`packages/engine`"), ["packages/engine"]);
});

test("strips line ranges, columns and anchors before checking", () => {
  assert.deepEqual(stalePathsIn("`scripts/tasks/next-task-number.sh:12-20` `tasks.ts:12:3` `CLAUDE.md#commands`"), []);
  assert.deepEqual(stalePathsIn("`gone.ts:12-20` `gone.ts:12:3` `GONE.md#commands`"), ["gone.ts", "gone.ts", "GONE.md"]);
});

test("only a real fence hides the lines after it", () => {
  assert.deepEqual(stalePathsIn("```npm ci``` installs everything\n`gone.ts`"), ["gone.ts"]);
  assert.deepEqual(stalePathsIn("````md\n```\n`inside.ts`\n```\n````\n`gone.ts`"), ["gone.ts"]);
});

test("accepts a task category's directory when it's empty, but not a missing file in it", () => {
  assert.deepEqual(stalePathsIn("`tasks/bug/` `tasks/bugs/` `tasks/bug/gone.md`"), ["tasks/bugs/", "tasks/bug/gone.md"]);
});

const MARKDOWN_FILES = [
  { file: "AGENTS.md", text: "# Rules\n## Task Tracking\n## API Layer (`apps/api`)" },
  { file: "apps/web/guidelines/STORE.md", text: "## 8. API contract" },
];
const staleSectionsIn = (text, file = "CLAUDE.md") => findStaleSections([{ file, text }], MARKDOWN_FILES).map((stale) => stale.path);

test("accepts a pointer to a real section, by name, number or link", () => {
  assert.deepEqual(staleSectionsIn("see `AGENTS.md` § Task Tracking. Also AGENTS.md § API Layer \u203a Types"), []);
  assert.deepEqual(staleSectionsIn("[`STORE.md`](../web/guidelines/STORE.md) § 8: a contract", "apps/web/guidelines/OTHER.md"), []);
});

test("reports a pointer to a section the file doesn't have", () => {
  assert.deepEqual(staleSectionsIn("`AGENTS.md` § Branches"), ["AGENTS.md § Branches"]);
  assert.deepEqual(staleSectionsIn("`AGENTS.md` § Task Trackings"), ["AGENTS.md § Task Trackings"]);
  assert.deepEqual(staleSectionsIn("`apps/web/guidelines/STORE.md` § 9"), ["apps/web/guidelines/STORE.md § 9"]);
});

test("checks every pointer on a line", () => {
  assert.deepEqual(staleSectionsIn("`AGENTS.md` § Task Tracking and `AGENTS.md` § Nope"), ["AGENTS.md § Nope"]);
});

test("checks a pointer that shortens the file's path, and reports one to a missing file", () => {
  assert.deepEqual(staleSectionsIn("`STORE.md` § 8, `STORE.md` § 99"), ["STORE.md § 99"]);
  assert.deepEqual(staleSectionsIn("# see tasks/README.md § Rules", "scripts/tasks/x.mjs"), ["tasks/README.md § Rules"]);
});
