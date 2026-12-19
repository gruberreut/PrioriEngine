#!/usr/bin/env node
// Prints the open task sections to choose work from. Goes through the categories
// in read order and stops at the first with a section that is ready to start.
// Sections whose "Not before" date has come are printed first, whatever their
// category; until then they're only shown with --all.
// Run it before choosing work (CLAUDE.md § Task Tracking).
//
// Usage: node scripts/tasks/task-index.mjs [--limit <n>] [--all]
//   --limit <n>  ready sections to show per category (default 5)
//   --all        every open section in every category
import path from "node:path";
import { parseArgs } from "node:util";
import { CATEGORIES, isFullyTicked, parseTaskSections, readTaskFiles } from "./task-sections.mjs";

const DEFAULT_LIMIT = 5;

const isOpen = (section) => !section.isArchived && !isFullyTicked(section);

// Compares 10.9 and 10.12 as numbers with two parts, not as decimals.
function compareByPriorityThenNumber(a, b) {
  const [aMain, aSub = 0] = a.number.split(".").map(Number);
  const [bMain, bSub = 0] = b.number.split(".").map(Number);
  return a.priority - b.priority || aMain - bMain || aSub - bSub;
}

/** Today in the local time zone, as YYYY-MM-DD. */
function getToday() {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
}

/**
 * @param sections as returned by parseTaskSections, with no problems reported
 * @param options.today YYYY-MM-DD
 */
export function formatTaskIndex(sections, { today, limit = DEFAULT_LIMIT, showAll = false }) {
  const openNumbers = new Set(sections.filter(isOpen).map((section) => section.number));
  const isUnblocked = (section) => !section.blockedBy.some((number) => openNumbers.has(number));

  const isWaitingForDate = (section) => section.notBefore > today;
  const canStart = (section) => isUnblocked(section) && !isWaitingForDate(section);

  const formatSection = (section) => {
    const items = section.itemCount ? `${section.openItemCount}/${section.itemCount} open` : "no items yet";
    const blockers = section.blockedBy.map((number) => `§ ${number} ${openNumbers.has(number) ? "open" : "done"}`);
    const blockedBy = blockers.length ? `; blocked by: ${blockers.join(", ")}` : "";
    const notBefore = section.notBefore ? `; not before ${section.notBefore}` : "";
    return `  p${section.priority} § ${section.number} ${section.title} (${items}${blockedBy}${notBefore})\n     tasks/${section.file}`;
  };

  const output = [];
  const dueSections = sections
    .filter((section) => isOpen(section) && section.notBefore && canStart(section))
    .sort(compareByPriorityThenNumber);
  if (dueSections.length) output.push("due now:", ...dueSections.map(formatSection));

  for (const category of CATEGORIES) {
    const openSections = sections
      .filter((section) => section.directory === category && isOpen(section))
      .sort(compareByPriorityThenNumber);
    const readySections = openSections.filter(canStart);

    const lastShown = readySections[limit - 1] ?? openSections.at(-1);
    const shownSections = showAll
      ? openSections
      : openSections.slice(0, openSections.indexOf(lastShown) + 1).filter((section) => !isWaitingForDate(section));
    const hiddenCount = openSections.length - shownSections.length;

    output.push(`${category}: ${openSections.length} open, ${readySections.length} ready to start`);
    output.push(...shownSections.map(formatSection));
    if (hiddenCount) output.push(`  ${hiddenCount} more, shown with --all`);
    if (readySections.length && !showAll) break;
  }
  return output.join("\n");
}

function main() {
  const { values } = parseArgs({ options: { limit: { type: "string" }, all: { type: "boolean" } } });
  const limit = Number(values.limit ?? DEFAULT_LIMIT);
  if (!Number.isInteger(limit) || limit < 1) throw new Error("--limit must be a whole number of at least 1");

  const { sections, problems } = parseTaskSections(readTaskFiles(path.join(import.meta.dirname, "../../tasks")));
  if (problems.length) {
    console.error(`Can't build the task index:\n\n  ${problems.join("\n  ")}`);
    process.exitCode = 1;
    return;
  }
  console.log(formatTaskIndex(sections, { today: getToday(), limit, showAll: values.all }));
}

if (import.meta.main) main();
