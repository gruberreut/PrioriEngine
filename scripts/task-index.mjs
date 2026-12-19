#!/usr/bin/env node
// Prints the open task sections to choose work from. Goes through the categories
// in read order and stops at the first with an open section that nothing blocks.
// Run it before choosing work (CLAUDE.md § Task Tracking).
//
// Usage: node scripts/task-index.mjs [--limit <n>] [--all]
//   --limit <n>  unblocked sections to show per category (default 5)
//   --all        every open section in every category
import path from "node:path";
import { parseArgs } from "node:util";
import { ACTIVE_CATEGORIES, isFullyTicked, parseTaskSections, readTaskFiles } from "./lib/task-sections.mjs";

const DEFAULT_LIMIT = 5;

const isOpen = (section) => !section.isArchived && !isFullyTicked(section);

// Compares 10.9 and 10.12 as numbers with two parts, not as decimals.
function compareByPriorityThenNumber(a, b) {
  const [aMain, aSub = 0] = a.number.split(".").map(Number);
  const [bMain, bSub = 0] = b.number.split(".").map(Number);
  return a.priority - b.priority || aMain - bMain || aSub - bSub;
}

/** @param sections as returned by parseTaskSections, with no problems reported */
export function formatTaskIndex(sections, { limit = DEFAULT_LIMIT, showAll = false } = {}) {
  const openNumbers = new Set(sections.filter(isOpen).map((section) => section.number));
  const isUnblocked = (section) => !section.blockedBy.some((number) => openNumbers.has(number));

  const formatSection = (section) => {
    const items = section.itemCount ? `${section.openItemCount}/${section.itemCount} open` : "no items yet";
    const blockers = section.blockedBy.map((number) => `§ ${number} ${openNumbers.has(number) ? "open" : "done"}`);
    const blockedBy = blockers.length ? `; blocked by: ${blockers.join(", ")}` : "";
    return `  p${section.priority} § ${section.number} ${section.title} (${items}${blockedBy})\n     tasks/${section.file}`;
  };

  const output = [];
  for (const { directory } of ACTIVE_CATEGORIES) {
    const openSections = sections
      .filter((section) => section.directory === directory && isOpen(section))
      .sort(compareByPriorityThenNumber);
    const unblockedSections = openSections.filter(isUnblocked);

    const lastShown = showAll ? undefined : unblockedSections[limit - 1];
    const shownSections = lastShown ? openSections.slice(0, openSections.indexOf(lastShown) + 1) : openSections;
    const hiddenCount = openSections.length - shownSections.length;

    output.push(`${directory}: ${openSections.length} open, ${unblockedSections.length} unblocked`);
    output.push(...shownSections.map(formatSection));
    if (hiddenCount) output.push(`  ${hiddenCount} more, shown with --all`);
    if (unblockedSections.length && !showAll) break;
  }
  return output.join("\n");
}

function main() {
  const { values } = parseArgs({ options: { limit: { type: "string" }, all: { type: "boolean" } } });
  const limit = Number(values.limit ?? DEFAULT_LIMIT);
  if (!Number.isInteger(limit) || limit < 1) throw new Error("--limit must be a whole number of at least 1");

  const { sections, problems } = parseTaskSections(readTaskFiles(path.join(import.meta.dirname, "../tasks")));
  if (problems.length) {
    console.error(`Can't build the task index:\n\n  ${problems.join("\n  ")}`);
    process.exitCode = 1;
    return;
  }
  console.log(formatTaskIndex(sections, { limit, showAll: values.all }));
}

if (import.meta.main) main();
