// Reads the decision records in every decisions/ folder. Shared by
// decision-index.mjs and check-decisions.mjs. The format is
// documentation/templates/decision-record.md.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

export const SHARED_FOLDER = "documentation/decisions";
/** Each part's own folder. A decision about several parts, or about the process, is in SHARED_FOLDER. */
export const PART_FOLDERS = {
  engine: "packages/engine/decisions",
  api: "apps/api/decisions",
  web: "apps/web/decisions",
};
export const AREAS = [...Object.keys(PART_FOLDERS), "process"];

const FILE_NAME = /^(\d{4})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;
const HEADING = /^# (\d{4})\. (\S.*)$/;
const STATUS = /^(?:Accepted|Retired|Superseded by (\d{4}))$/;
const TEMPLATE_PLACEHOLDER = /^<.*>$/;
const SECTIONS = ["Context", "Decision", "Consequences", "Alternatives rejected"];

function isCalendarDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

/** The lines with fenced code blocks and inline code emptied, so an example isn't read as a heading or a comment. */
function blankOutCode(lines) {
  let openFence = null;
  return lines.map((line) => {
    if (openFence) {
      const closingFence = line.match(/^\s*(`{3,})\s*$/)?.[1];
      if (closingFence && closingFence.length >= openFence.length) openFence = null;
      return "";
    }
    // Backticks later on the line make it an inline code span, not a fence.
    openFence = line.match(/^\s*(`{3,})[^`]*$/)?.[1] ?? null;
    return openFence ? "" : line.replace(/`[^`]*`/g, "");
  });
}

/** @returns every file in the decisions/ folders, as { file, text }, `file` being relative to repoRoot */
export function readDecisionFiles(repoRoot) {
  return [SHARED_FOLDER, ...Object.values(PART_FOLDERS)]
    .filter((folder) => existsSync(path.join(repoRoot, folder)))
    .flatMap((folder) =>
      readdirSync(path.join(repoRoot, folder), { withFileTypes: true, recursive: true })
        .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
        .map((entry) => path.relative(repoRoot, path.join(entry.parentPath, entry.name)).split(path.sep).join("/")),
    )
    .map((file) => ({ file, text: readFileSync(path.join(repoRoot, file), "utf8") }));
}

/**
 * @param decisionFiles [{ file, text }], as returned by readDecisionFiles
 * @returns { decisions, problems }: the decisions in number order, and a message
 * for each thing that doesn't follow the format
 */
export function parseDecisions(decisionFiles) {
  const decisions = [];
  const problems = [];
  for (const { file, text } of decisionFiles) {
    const report = (message) => problems.push(`${file}: ${message}`);
    const folder = path.posix.dirname(file);
    const number = path.posix.basename(file).match(FILE_NAME)?.[1];
    const part = Object.keys(PART_FOLDERS).find((name) => PART_FOLDERS[name] === folder);
    if (!number || (!part && folder !== SHARED_FOLDER)) {
      report("isn't named NNNN-<slug>.md, directly in a decisions/ folder");
      continue;
    }

    const lines = text.split(/\r?\n/);
    const linesWithoutCode = blankOutCode(lines);
    const heading = lines[0].match(HEADING);
    if (heading?.[1] !== number) report(`the first line isn't "# ${number}. <Title>"`);
    if (TEMPLATE_PLACEHOLDER.test(heading?.[2] ?? "")) report("the title is still the template's placeholder");
    if (linesWithoutCode.some((line) => line.includes("<!--"))) report("still has a comment from the template");

    const firstSection = lines.findIndex((line) => line.startsWith("## "));
    const openingLines = firstSection === -1 ? lines : lines.slice(0, firstSection);
    const readField = (label) => {
      const values = openingLines.filter((line) => line.startsWith(label)).map((line) => line.slice(label.length).trim());
      if (values.length > 1) report(`has more than one "${label}" line`);
      return values[0];
    };

    const status = readField("Status:");
    const supersededBy = status?.match(STATUS)?.[1];
    if (!STATUS.test(status ?? "")) report('needs a line "Status: Accepted", "Status: Retired" or "Status: Superseded by NNNN"');
    if (!isCalendarDate(readField("Date:") ?? "")) report('needs a line "Date: YYYY-MM-DD"');
    const enforcedBy = readField("Enforced by:");
    if (!enforcedBy) report('needs a line "Enforced by: <check>", or "Enforced by: nothing"');
    const summary = readField("**Summary:**");
    if (!summary) report('needs a line "**Summary:** <one line>"');

    for (const [label, value] of [["Enforced by", enforcedBy], ["Summary", summary]]) {
      if (TEMPLATE_PLACEHOLDER.test(value ?? "")) report(`"${label}" is still the template's placeholder`);
    }

    const affects = readField("Affects:");
    const affectedAreas = part ? [part] : (affects ?? "").split(",").map((area) => area.trim());
    if (part && affects !== undefined) report(`has an "Affects" line, but its folder already says "${part}"; a decision about more parts goes in ${SHARED_FOLDER}/`);
    if (!part && !affectedAreas.every((area) => AREAS.includes(area))) report(`needs a line "Affects: " with one or more of ${AREAS.join(", ")}, separated by commas`);

    const sectionNames = linesWithoutCode.filter((line) => line.startsWith("## ")).map((line) => line.slice(3).trim());
    if (sectionNames.join("|") !== SECTIONS.join("|")) report(`its "##" sections aren't exactly: ${SECTIONS.join(", ")}`);
    for (const [index, line] of linesWithoutCode.entries()) {
      if (!line.startsWith("## ")) continue;
      const nextSection = linesWithoutCode.findIndex((other, otherIndex) => otherIndex > index && other.startsWith("## "));
      const body = lines.slice(index + 1, nextSection === -1 ? undefined : nextSection);
      if (!body.some((bodyLine) => bodyLine.trim())) report(`"${line}" is empty`);
    }

    decisions.push({ file, number, title: heading?.[2], status, supersededBy, summary, affectedAreas });
  }

  for (const [number, sameNumber] of Map.groupBy(decisions, (decision) => decision.number)) {
    if (sameNumber.length > 1) problems.push(`${number} is used more than once: ${sameNumber.map(({ file }) => file).join(", ")}`);
  }
  const knownNumbers = new Set(decisions.map((decision) => decision.number));
  for (const { file, number, supersededBy } of decisions) {
    if (!supersededBy) continue;
    if (!knownNumbers.has(supersededBy)) problems.push(`${file}: superseded by ${supersededBy}, which doesn't exist`);
    else if (supersededBy <= number) problems.push(`${file}: superseded by ${supersededBy}, which isn't a later decision`);
  }
  return { decisions: decisions.sort((a, b) => a.number.localeCompare(b.number)), problems };
}
