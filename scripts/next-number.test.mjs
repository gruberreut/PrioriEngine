import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("./next-number.sh", import.meta.url));

/** Runs the script in a new repo with these files uncommitted, and others only on another branch of its remote. */
const nextNumber = (kind, { workingTree = [], remoteBranch = [] }) => {
  const root = mkdtempSync(path.join(tmpdir(), "next-number-"));
  const remote = path.join(root, "remote");
  const clone = path.join(root, "clone");
  const git = (cwd, ...args) =>
    execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", ...args], { cwd, stdio: "pipe" });
  const addFiles = (repo, files) => {
    for (const file of files) {
      mkdirSync(path.join(repo, path.dirname(file)), { recursive: true });
      writeFileSync(path.join(repo, file), "");
    }
  };
  try {
    git(root, "init", "--quiet", "--initial-branch=main", remote);
    git(remote, "commit", "--quiet", "--allow-empty", "-m", "Start");
    git(root, "clone", "--quiet", remote, clone);
    // Pushed after the clone, so the script has to fetch it.
    git(remote, "checkout", "--quiet", "-b", "open-pr");
    addFiles(remote, remoteBranch);
    git(remote, "add", "--all");
    git(remote, "commit", "--quiet", "--allow-empty", "-m", "Add files");
    addFiles(clone, workingTree);
    return execFileSync("bash", [SCRIPT, kind], { cwd: clone, encoding: "utf8" }).trim();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

const FILES = [
  "tasks/tech/p2-9-tech-a.md",
  "tasks/done/12-feature-archived.md",
  "tasks/bug/p1-10.9-bug-a.md",
  "tasks/done/10.10-bug-archived.md",
  "documentation/decisions/0008-a.md",
  "apps/web/decisions/0009-b.md",
];

test("each kind has its own numbers and format, across all its folders", () => {
  assert.equal(nextNumber("section", { workingTree: FILES }), "13");
  assert.equal(nextNumber("bug", { workingTree: FILES }), "10.11");
  assert.equal(nextNumber("decision", { workingTree: FILES }), "0010");
});

test("counts a number taken only on another remote branch", () => {
  assert.equal(nextNumber("section", { workingTree: FILES, remoteBranch: ["tasks/tech/p1-20-tech-b.md"] }), "21");
  assert.equal(nextNumber("bug", { workingTree: FILES, remoteBranch: ["tasks/bug/p1-10.30-bug-b.md"] }), "10.31");
  assert.equal(nextNumber("decision", { workingTree: FILES, remoteBranch: ["apps/api/decisions/0040-c.md"] }), "0041");
});

test("starts at 1 when there are no files of that kind", () => {
  assert.equal(nextNumber("section", {}), "1");
  assert.equal(nextNumber("bug", {}), "10.1");
  assert.equal(nextNumber("decision", {}), "0001");
});

test("rejects a missing or unknown kind", () => {
  for (const args of [[], ["task"]]) {
    const { status, stderr } = spawnSync("bash", [SCRIPT, ...args], { encoding: "utf8" });
    assert.equal(status, 1);
    assert.match(stderr, /usage: .* section\|bug\|decision/);
  }
});
