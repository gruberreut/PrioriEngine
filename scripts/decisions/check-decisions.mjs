#!/usr/bin/env node
// Checks that every decision record follows documentation/templates/decision-record.md,
// that numbers are used once, and that a superseded record names a later one that exists.
//
// Usage: node scripts/decisions/check-decisions.mjs   (exit 1 lists the problems)
import path from "node:path";
import { parseDecisions, readDecisionFiles } from "./decision-records.mjs";

const { decisions, problems } = parseDecisions(readDecisionFiles(path.join(import.meta.dirname, "../..")));
if (problems.length === 0) {
  console.log(`${decisions.length} decision records follow the template.`);
} else {
  console.error(`The decision records don't follow documentation/templates/decision-record.md:\n\n  ${problems.join("\n  ")}`);
  process.exitCode = 1;
}
