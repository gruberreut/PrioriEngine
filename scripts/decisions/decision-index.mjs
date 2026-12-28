#!/usr/bin/env node
// Prints the decision records: number, title, status, file and summary. Run it
// before changing a design or a process rule (AGENTS.md § Decision Records).
//
// Usage: node scripts/decisions/decision-index.mjs [--area <engine|api|web|process>]
//   --area  only the decisions that affect this area, the shared ones included
import path from "node:path";
import { parseArgs } from "node:util";
import { AREAS, parseDecisions, readDecisionFiles } from "./decision-records.mjs";

const OLDER_DECISIONS = "Older decisions are still in documentation/ARCHITECTURE.md and documentation/PROCESS.md.";

/** @param decisions as returned by parseDecisions, with no problems reported */
export function formatDecisionIndex(decisions, { area } = {}) {
  const shownDecisions = decisions.filter((decision) => !area || decision.affectedAreas.includes(area));
  return [
    `${shownDecisions.length} decision records${area ? ` for ${area}` : ""}`,
    ...shownDecisions.map(({ number, title, status, file, summary }) => `  ${number} ${title} (${status})\n     ${file}\n     ${summary}`),
    OLDER_DECISIONS,
  ].join("\n");
}

function main() {
  const { area } = parseArgs({ options: { area: { type: "string" } } }).values;
  if (area !== undefined && !AREAS.includes(area)) {
    console.error(`--area must be one of: ${AREAS.join(", ")}`);
    process.exitCode = 1;
    return;
  }
  const { decisions, problems } = parseDecisions(readDecisionFiles(path.join(import.meta.dirname, "../..")));
  if (problems.length) {
    console.error(`Can't build the decision index:\n\n  ${problems.join("\n  ")}`);
    process.exitCode = 1;
    return;
  }
  console.log(formatDecisionIndex(decisions, { area }));
}

if (import.meta.main) main();
