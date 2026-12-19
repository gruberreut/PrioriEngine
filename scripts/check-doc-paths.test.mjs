import assert from "node:assert/strict";
import { test } from "node:test";
import { findStalePaths } from "./check-doc-paths.mjs";

const REPO_FILES = [
  "CLAUDE.md",
  "apps/api/CLAUDE.md",
  "apps/api/src/routes/tasks.ts",
  "scripts/next-task-number.sh",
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
  assert.deepEqual(stalePathsIn("`scripts/next-task-number.sh section` `@CLAUDE.md` `tasks.ts:12`"), []);
  assert.deepEqual(stalePathsIn("`scripts/gone.sh section` `@GONE.md` `gone.ts:12`"), ["scripts/gone.sh", "GONE.md", "gone.ts"]);
});

test("ignores placeholders, globs, git refs, routes, packages and fenced blocks", () => {
  assert.deepEqual(
    stalePathsIn("`apps/<name>.ts` `{Name}Page.tsx` `docs/*.md` `origin/main..HEAD` `GET /openapi.yaml` `@tanstack/react-query` `try/catch` `.tsx`"),
    [],
  );
  assert.deepEqual(stalePathsIn("```\n`gone.ts`\n```"), []);
});

test("ignores names that are missing on purpose", () => {
  assert.deepEqual(stalePathsIn("`MEMORY.md`"), []);
});
