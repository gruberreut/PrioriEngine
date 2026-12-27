#!/usr/bin/env node
// Checks that every backticked file path in the agent docs exists, so a moved or
// renamed file can't leave a stale reference. Why it works this way:
// documentation/PROCESS.md § CI.
//
// Usage: node scripts/check-doc-paths.mjs   (exit 1 lists the stale paths)
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CHECKED_DOCS = [
  /(^|\/)(AGENTS|CLAUDE)\.md$/,
  /^documentation\/PROCESS\.md$/,
  /(^|\/)guidelines\/.*\.md$/,
  /^tasks\/README\.md$/,
  /^\.claude\/skills\/.*\.md$/,
  /^\.github\/pull_request_template\.md$/,
];

// Names a doc mentions on purpose although no such file is in the repo. Listed
// per doc, so the same name still counts as stale anywhere else.
const INTENTIONALLY_MISSING_PATHS_BY_DOC = {
  // Old and rejected layouts, named in the reasoning
  "documentation/PROCESS.md": [
    "TASKS.md",
    "tasks/bugs.md",
    "design.md",
    "tasks/TASKS-BUGS.md",
    "tasks/TASKS-AI-PROCESS.md",
    "tasks/TASKS-TECH.md",
    "tasks/TASKS-FEATURES.md",
    "INDEX.md",
  ],
  // Examples of a naming pattern
  "apps/web/guidelines/COMPONENT_BEST_PRACTICES.md": ["PascalCase.tsx", "PascalCase.stories.tsx", "PascalCase/index.ts"],
  // The agent's memory index, kept outside the repo
  ".claude/skills/harness-review/SKILL.md": ["MEMORY.md"],
  ".claude/skills/harness-review/context-size.md": ["MEMORY.md"],
};

// Listed by name so that mentions of one of these folders are still recognized
// as paths, and reported, after the folder itself is renamed or removed.
const KNOWN_TOP_LEVEL_DIRS = [".claude", ".github", "apps", "documentation", "guidelines", "packages", "scripts", "tasks"];

// Git doesn't keep an empty directory, so one of these is missing whenever its
// last section is archived (e.g. no open bugs).
const DIRS_THAT_CAN_BE_EMPTY = ["tasks/bug", "tasks/ai-process", "tasks/tech", "tasks/feature"];

const FILE_EXTENSION = /[^/]\.(md|mdx|ts|tsx|js|mjs|cjs|css|html|json|ya?ml|sh|sql)$/;
const LINE_REFERENCE_OR_ANCHOR = /((:\d+(-\d+)?)+|#.*)$/;
const PLACEHOLDER_OR_GLOB = /[<>{}*$~]/;

function listAllPaths(repoFiles) {
  const allPaths = new Set([...repoFiles, ...DIRS_THAT_CAN_BE_EMPTY]);
  for (const file of repoFiles) {
    for (let dir = path.posix.dirname(file); dir !== "."; dir = path.posix.dirname(dir)) allPaths.add(dir);
  }
  return allPaths;
}

/** The file paths in one line of Markdown, including those inside a backticked command. */
function extractPaths(line, topLevelDirs) {
  return [...line.matchAll(/`([^`]+)`/g)]
    .flatMap(([, code]) => code.split(/\s+/))
    .map((word) => word.replace(/^["'(@]+/, "").replace(/["'),;]+$/, "").replace(LINE_REFERENCE_OR_ANCHOR, ""))
    .filter((word) => !PLACEHOLDER_OR_GLOB.test(word) && !word.startsWith("/") && !word.includes("://"))
    .filter((word) => {
      const startsInTopLevelDir = word.includes("/") && topLevelDirs.has(word.split("/")[0]);
      return FILE_EXTENSION.test(word) || word.endsWith("/") || startsInTopLevelDir;
    });
}

/** @param docs [{ file, text }], @param repoFiles every file in the repo, relative to its root */
export function findStalePaths(docs, repoFiles) {
  const allPaths = listAllPaths(repoFiles);
  const topLevelDirs = new Set([
    ...KNOWN_TOP_LEVEL_DIRS,
    ...repoFiles.filter((file) => file.includes("/")).map((file) => file.split("/")[0]),
  ]);

  const pathExists = (docFile, mentionedPath) => {
    const target = mentionedPath.replace(/\/$/, "");
    if (allPaths.has(target)) return true;
    if (allPaths.has(path.posix.join(path.posix.dirname(docFile), target))) return true;
    // A path written from the repo root must match exactly; a shortened one
    // (`routes/tasks.ts`) may match the end of any real path.
    if (target.includes("/") && topLevelDirs.has(target.split("/")[0])) return false;
    return [...allPaths].some((candidate) => candidate.endsWith(`/${target}`));
  };

  return docs.flatMap(({ file, text }) => {
    const intentionallyMissing = INTENTIONALLY_MISSING_PATHS_BY_DOC[file] ?? [];
    let openFence = null;
    return text.split("\n").flatMap((line, index) => {
      if (openFence) {
        const closingFence = line.match(/^\s*(`{3,})\s*$/)?.[1];
        if (closingFence && closingFence.length >= openFence.length) openFence = null;
        return [];
      }
      // Backticks later on the line make it an inline code span, not a fence.
      openFence = line.match(/^\s*(`{3,})[^`]*$/)?.[1] ?? null;
      if (openFence) return [];
      return extractPaths(line, topLevelDirs)
        .filter((mentioned) => !intentionallyMissing.includes(mentioned) && !pathExists(file, mentioned))
        .map((mentioned) => ({ file, line: index + 1, path: mentioned }));
    });
  });
}

function main() {
  process.chdir(path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));
  // New files count before they're committed, and deleted ones stop counting.
  const repoFiles = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { encoding: "utf8" })
    .split("\0")
    .filter((file) => file && existsSync(file));
  const docs = repoFiles
    .filter((file) => CHECKED_DOCS.some((pattern) => pattern.test(file)))
    .map((file) => ({ file, text: readFileSync(file, "utf8") }));

  const stalePaths = findStalePaths(docs, repoFiles);
  if (stalePaths.length === 0) {
    console.log(`Every path in ${docs.length} agent docs exists.`);
    return;
  }
  console.error("These agent docs mention paths that don't exist:\n");
  for (const stale of stalePaths) console.error(`  ${stale.file}:${stale.line}  ${stale.path}`);
  console.error("\nFix the path, or add it to INTENTIONALLY_MISSING_PATHS_BY_DOC in scripts/check-doc-paths.mjs if it's deliberate.");
  process.exitCode = 1;
}

if (import.meta.main) main();
