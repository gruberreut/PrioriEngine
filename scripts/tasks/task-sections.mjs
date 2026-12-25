// Reads the task sections under tasks/, one file per section, and the closed
// archive tasks/TASKS-DONE.md. Shared by task-index.mjs and
// check-tasks-consistency.mjs. The layout is described in CLAUDE.md § Task Tracking.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/** In the order work is chosen. Each is a directory in tasks/ and a part of its files' names. */
export const CATEGORIES = ["bug", "ai-process", "tech", "feature"];
const DONE_DIRECTORY = "done";
const CLOSED_ARCHIVE = "TASKS-DONE.md";
const TASKS_README = "README.md";

const FILE_NAME = new RegExp(
  String.raw`^(?:p([123])-)?(\d+(?:\.\d+)?)-(${CATEGORIES.join("|")})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$`,
);
const SECTION_HEADING = /^(?:## (\d+)\.|### (10\.\d+)) +(.+)$/;
const CHECKBOX = /^\s*(?:[-*+]|\d+[.)]) \[([ xX])\]/;
const LOOKS_LIKE_CHECKBOX = /^\s*(?:[-*+]|\d+[.)])\s*\[\s*[xX]?\s*\](?!\()/;
// These also match inside a list item, checkbox or quote, so that a line in the
// wrong form is reported instead of skipped.
const LOOKS_LIKE_BLOCKED_BY = /^\s*(?:(?:[-*+>]|\d+[.)]|\[[ xX]\])\s*)*[*_]*blocked by\b/i;
const LOOKS_LIKE_NOT_BEFORE = /^\s*(?:(?:[-*+>]|\d+[.)]|\[[ xX]\])\s*)*[*_]*not before\b/i;
const BLOCKED_BY = /^\*\*Blocked by:\*\* § \d+(?:\.\d+)?(?:, § \d+(?:\.\d+)?)*$/;
const NOT_BEFORE = /^\*\*Not before:\*\* (\d{4}-\d{2}-\d{2})$/;

/** A blocker's explanation is the text line right after it: not blank, not an item and not another field line. */
const isBlockerExplanation = (line) => Boolean(line?.trim()) && !LOOKS_LIKE_CHECKBOX.test(line) && !/^\*\*[^*]+:\*\*/.test(line);

const headingNumber = (line) => {
  const match = line.match(SECTION_HEADING);
  return match && (match[1] ?? match[2]);
};

function isCalendarDate(text) {
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

/** @returns every file under tasksDir but its README, as { file, text }, `file` being relative to tasksDir */
export function readTaskFiles(tasksDir) {
  return readdirSync(tasksDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
    .map((entry) => path.relative(tasksDir, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"))
    .filter((file) => file !== TASKS_README)
    .sort()
    .map((file) => ({ file, text: readFileSync(path.join(tasksDir, file), "utf8") }));
}

/** The numbers of the sections that block each other in a loop (or themselves), one list per loop. */
function findBlockingLoops(sections) {
  const blockersByNumber = new Map(sections.map((section) => [section.number, section.blockedBy ?? []]));
  const checkedNumbers = new Set();
  const loops = [];
  const follow = (number, chain) => {
    if (chain.includes(number)) {
      loops.push([...chain.slice(chain.indexOf(number)), number]);
      return;
    }
    if (checkedNumbers.has(number)) return;
    checkedNumbers.add(number);
    for (const blocker of blockersByNumber.get(number) ?? []) follow(blocker, [...chain, number]);
  };
  for (const number of blockersByNumber.keys()) follow(number, []);
  return loops;
}

/**
 * @param taskFiles [{ file, text }], as returned by readTaskFiles
 * @returns { sections, problems }. Each problem is a message naming a file that
 * doesn't follow the format.
 */
export function parseTaskSections(taskFiles) {
  const sections = [];
  const problems = [];
  for (const { file, text } of taskFiles) {
    const lines = text.split(/\r?\n/);
    if (file === CLOSED_ARCHIVE) {
      for (const number of lines.map(headingNumber).filter(Boolean)) sections.push({ file, number, isArchived: true });
      continue;
    }
    const report = (message) => problems.push(`${file}: ${message}`);

    const directory = path.posix.dirname(file).split("/")[0];
    const isArchived = directory === DONE_DIRECTORY;
    if (!isArchived && !CATEGORIES.includes(directory)) {
      report("isn't in one of the task directories");
      continue;
    }
    const fileNameMatch = file.slice(directory.length + 1).match(FILE_NAME);
    if (!fileNameMatch || (!fileNameMatch[1] && !isArchived)) {
      report("the file name isn't p<1|2|3>-<N>-<category>-<slug>.md");
      continue;
    }
    const [, priority, number, category] = fileNameMatch;

    if (!isArchived && category !== directory) report(`a "${category}" file can't be in ${directory}/`);
    if (number.startsWith("10.") !== (category === "bug") || (number.includes(".") && !number.startsWith("10."))) {
      report("bugs, and only bugs, are numbered 10.N");
    }

    const title = lines[0].match(SECTION_HEADING)?.[3];
    if (headingNumber(lines[0]) !== number) report(`the first line isn't the heading of § ${number}`);
    const extraHeading = lines.slice(1).map(headingNumber).find(Boolean);
    if (extraHeading) report(`also holds § ${extraHeading}; each section has its own file`);

    if (isArchived) {
      const type = lines.slice(1).find((line) => line.trim())?.match(/^Type: (.+)$/)?.[1].trim();
      if (type && type !== category) report(`"Type: ${type}" doesn't match "${category}" in the file name`);
    }

    const blockedBy = [];
    for (const [index, line] of isArchived ? [] : lines.entries()) {
      if (!LOOKS_LIKE_BLOCKED_BY.test(line)) continue;
      if (!BLOCKED_BY.test(line.trimEnd())) {
        report(`can't read "${line}"; write "**Blocked by:** § N, § M" and put explanations on the next line`);
        continue;
      }
      blockedBy.push(...[...line.matchAll(/§ ([\d.]+)/g)].map(([, target]) => target));
      if (!isBlockerExplanation(lines[index + 1])) {
        report(`"${line.trimEnd()}" has no explanation; on the next line, say why the section must wait for each blocker`);
      }
    }

    let notBefore;
    for (const line of isArchived ? [] : lines.filter((candidate) => LOOKS_LIKE_NOT_BEFORE.test(candidate))) {
      const date = line.trimEnd().match(NOT_BEFORE)?.[1];
      if (date && isCalendarDate(date) && !notBefore) notBefore = date;
      else report(`can't read "${line}"; write one "**Not before:** YYYY-MM-DD" and put explanations on the next line`);
    }

    for (const line of lines.filter((candidate) => LOOKS_LIKE_CHECKBOX.test(candidate) && !CHECKBOX.test(candidate))) {
      report(`can't read "${line}"; write an item as "- [ ]" or "- [x]"`);
    }
    const checkboxes = lines.map((line) => line.match(CHECKBOX)?.[1]).filter(Boolean);
    sections.push({
      file,
      number,
      isArchived,
      directory,
      priority: priority && Number(priority),
      title: title?.replace(/ \(`[^`]+`\).*$/, ""),
      openItemCount: checkboxes.filter((mark) => mark === " ").length,
      itemCount: checkboxes.length,
      blockedBy,
      notBefore,
    });
  }

  const knownNumbers = new Set(sections.map((section) => section.number));
  for (const section of sections) {
    for (const target of section.blockedBy ?? []) {
      if (!knownNumbers.has(target)) problems.push(`${section.file}: blocked by § ${target}, which doesn't exist`);
    }
  }
  for (const loop of findBlockingLoops(sections)) {
    problems.push(`${loop.map((number) => `§ ${number}`).join(" is blocked by ")}, so none of it can start`);
  }
  return { sections, problems };
}

/** A section with no checkboxes is a placeholder, so it isn't fully ticked. */
export const isFullyTicked = (section) => section.itemCount > 0 && section.openItemCount === 0;
