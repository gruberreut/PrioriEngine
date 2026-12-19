#!/usr/bin/env node
// Checks that the task files follow the format in CLAUDE.md § Task Tracking:
// names, headings and "Blocked by" lines can be read, section numbers are unique
// across tasks/, and a section is in tasks/done/ exactly when it is finished.
//
// Usage: node scripts/tasks/check-tasks-consistency.mjs   (exit 1 lists the problems)
import path from "node:path";
import { isFullyTicked, parseTaskSections, readTaskFiles } from "./task-sections.mjs";

/** @param taskFiles [{ file, text }], as returned by readTaskFiles */
export function findTaskProblems(taskFiles) {
  const { sections, problems } = parseTaskSections(taskFiles);

  const sectionsByNumber = Map.groupBy(sections, (section) => section.number);
  const duplicateNumbers = [...sectionsByNumber]
    .filter(([, sameNumber]) => sameNumber.length > 1)
    .map(([number, sameNumber]) => `§ ${number} is used more than once: ${sameNumber.map(({ file }) => file).join(", ")}`);

  const unarchivedSections = sections
    .filter((section) => !section.isArchived && isFullyTicked(section))
    .map(({ file }) => `${file}: every item is ticked; archive it with git mv into tasks/done/`);

  const unfinishedArchivedSections = sections
    .filter((section) => section.isArchived && section.openItemCount > 0)
    .map(({ file }) => `${file}: archived with open items`);

  return [...problems, ...duplicateNumbers, ...unarchivedSections, ...unfinishedArchivedSections];
}

function main() {
  const taskFiles = readTaskFiles(path.join(import.meta.dirname, "../../tasks"));
  const problems = findTaskProblems(taskFiles);
  if (problems.length === 0) {
    console.log(`${taskFiles.length} task files are consistent.`);
    return;
  }
  console.error(`The task files have problems:\n\n  ${problems.join("\n  ")}`);
  process.exitCode = 1;
}

if (import.meta.main) main();
