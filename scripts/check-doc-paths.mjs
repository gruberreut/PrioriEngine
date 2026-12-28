#!/usr/bin/env node
// Checks that every backticked file path in the agent docs exists, and that every
// "<file>.md § <Section>" pointer names a real heading, so moving or renaming
// either can't leave a stale reference. Pointers are also checked in the hooks,
// scripts, workflows and lint config. Why it works this way:
// documentation/PROCESS.md § CI.
//
// Usage: node scripts/check-doc-paths.mjs   (exit 1 lists the stale ones)
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CHECKED_DOCS = [
  /(^|\/)(AGENTS|CLAUDE)\.md$/,
  /^documentation\/PROCESS\.md$/,
  /(^|\/)guidelines\/.*\.md$/,
  /(^|\/)decisions\/.*\.md$/,
  /^tasks\/README\.md$/,
  /^\.claude\/skills\/.*\.md$/,
  /^\.github\/pull_request_template\.md$/,
];

// Files whose comments and messages point at a doc's section.
const CHECKED_FOR_SECTIONS_ONLY = [
  /^\.claude\/hooks\/.*\.sh$/,
  /^\.github\/workflows\/.*\.yml$/,
  /^scripts\/(?!.*\.test\.mjs$).*\.(mjs|sh)$/,
  /^apps\/web\/eslint\.config\.js$/,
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
    ".cursor/",
  ],
  // Examples of a naming pattern
  "apps/web/guidelines/COMPONENT_BEST_PRACTICES.md": ["PascalCase.tsx", "PascalCase.stories.tsx", "PascalCase/", "index.ts"],
  // The agent's memory index, kept outside the repo
  ".claude/skills/harness-review/SKILL.md": ["MEMORY.md"],
  ".claude/skills/harness-review/context-size.md": ["MEMORY.md"],
};

// Listed by name so that mentions of one of these folders are still recognized
// as paths, and reported, after the folder itself is renamed or removed.
const KNOWN_TOP_LEVEL_DIRS = [".claude", ".github", "apps", "documentation", "guidelines", "packages", "scripts", "tasks"];

// Git doesn't keep an empty directory, so one of these is missing whenever its
// last section is archived (e.g. no open bugs), or before its first decision record.
const DIRS_THAT_CAN_BE_EMPTY = [
  "tasks/bug",
  "tasks/ai-process",
  "tasks/tech",
  "tasks/feature",
  "apps/api/decisions",
  "packages/engine/decisions",
];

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

// Matches "`<file>.md` § <Section>", with or without backticks, also when the file is a link.
const SECTION_POINTER = /([\w./-]+\.md)`?(?:\]\([^)]*\))?`? § (?=([^\n]+))/g; // a lookahead, so a line's next pointer is found too

const headingsOf = (text) =>
  text
    .split("\n")
    .map((line) => line.match(/^#{1,6} (.+)$/)?.[1])
    .filter(Boolean)
    .map((heading) => heading.replace(/`/g, "").trim());

/** Whether the text after "§ " starts with one of the headings, or with a numbered heading's number. */
function startsWithHeading(textAfterSign, headings) {
  const pointer = textAfterSign.replace(/`/g, "");
  const number = pointer.match(/^\d+(?:\.\d+)*[a-z]?\b/)?.[0];
  if (number) return headings.some((heading) => heading.startsWith(`${number}.`) || heading.startsWith(`${number} `));
  return headings.some((heading) => {
    // "API Server Structure (`apps/api`)" may be pointed at without its parenthesis.
    return [heading, heading.replace(/\s*\(.*\)$/, "")].some(
      (name) => pointer.startsWith(name) && !/^\w/.test(pointer.slice(name.length)),
    );
  });
}

/** @param docs [{ file, text }], @param markdownFiles [{ file, text }] every Markdown file a pointer may name */
export function findStaleSections(docs, markdownFiles) {
  const headingsByFile = new Map(markdownFiles.map(({ file, text }) => [file, headingsOf(text)]));

  /** The headings of each file the pointer may mean: a shortened name (`lld.md`) can match several. */
  const candidateHeadings = (docFile, target) => {
    const exact = headingsByFile.get(target) ?? headingsByFile.get(path.posix.join(path.posix.dirname(docFile), target));
    if (exact) return [exact];
    if (target.includes("/") && KNOWN_TOP_LEVEL_DIRS.includes(target.split("/")[0])) return [];
    return [...headingsByFile].filter(([file]) => file.endsWith(`/${target}`)).map(([, headings]) => headings);
  };

  return docs.flatMap(({ file, text }) =>
    text.split("\n").flatMap((line, index) =>
      [...line.matchAll(SECTION_POINTER)]
        .filter(([, target, textAfterSign]) => !candidateHeadings(file, target).some((headings) => startsWithHeading(textAfterSign, headings)))
        .map(([, target, textAfterSign]) => ({ file, line: index + 1, path: `${target} § ${textAfterSign.slice(0, 40)}` })),
    ),
  );
}

function main() {
  process.chdir(path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));
  // New files count before they're committed, and deleted ones stop counting.
  const repoFiles = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { encoding: "utf8" })
    .split("\0")
    .filter((file) => file && existsSync(file));
  const readMatching = (patterns) =>
    repoFiles
      .filter((file) => patterns.some((pattern) => pattern.test(file)))
      .map((file) => ({ file, text: readFileSync(file, "utf8") }));
  const docs = readMatching(CHECKED_DOCS);

  const stalePaths = [
    ...findStalePaths(docs, repoFiles),
    ...findStaleSections([...docs, ...readMatching(CHECKED_FOR_SECTIONS_ONLY)], readMatching([/\.md$/])),
  ];
  if (stalePaths.length === 0) {
    console.log(`Every path and section in ${docs.length} agent docs exists.`);
    return;
  }
  console.error("These files mention paths or sections that don't exist:\n");
  for (const stale of stalePaths) console.error(`  ${stale.file}:${stale.line}  ${stale.path}`);
  console.error("\nFix the path or section, or add a path to INTENTIONALLY_MISSING_PATHS_BY_DOC in scripts/check-doc-paths.mjs if it's deliberate.");
  process.exitCode = 1;
}

if (import.meta.main) main();
