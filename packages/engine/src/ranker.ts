import {
  DurationMatch,
  ExclusionRecord,
  NormalizedTask,
  RankResult,
  RankedTask,
  RuntimeParams,
  ScoreBreakdown,
  ScoreWeights,
} from "./types.js";

export const DEFAULT_WEIGHTS: ScoreWeights = {
  wPriority: 1.0,
  wUrgency: 0.25,
  wEnergy: 1.0,
  wFlow: 1.0,
  wSuggestion: 1.0,
};

// Matching tasks fill the results first; shorter ones pad before longer ones,
// because getting more than the user has time for is worse than getting less.
const DURATION_MATCH_FILL_ORDER: DurationMatch[] = ["exact", "shorter", "longer"];

// Exact tasks first, then shorter, then longer; within the shorter and longer
// groups, the duration nearest the available time first. Returns 0 for tasks
// of the same duration, which the score then orders.
function compareByDurationFit(a: RankedTask, b: RankedTask, availableTime: number): number {
  const groupOrder =
    DURATION_MATCH_FILL_ORDER.indexOf(a.breakdown.durationMatch) -
    DURATION_MATCH_FILL_ORDER.indexOf(b.breakdown.durationMatch);
  if (groupOrder !== 0) return groupOrder;
  return Math.abs(a.task.duration - availableTime) - Math.abs(b.task.duration - availableTime);
}

function durationMatchOf(duration: number, availableTime: number): DurationMatch {
  if (duration === availableTime) return "exact";
  return duration < availableTime ? "shorter" : "longer";
}

const energyIndex: Record<string, number> = {
  low: 0,
  medium: 1,
  high: 2,
};

function daysBetween(now: Date, iso: string): number {
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return 0;
  return Math.max(0, (now.getTime() - then.getTime()) / (1000 * 60 * 60 * 24));
}

function recurrenceWindowHours(recurrence: string | null): number {
  if (!recurrence) return 24;
  const r = recurrence.toLowerCase();
  if (r.includes("day")) return 24;
  if (r.includes("week")) return 24 * 7;
  if (r.includes("month")) return 24 * 30;
  return 24;
}

function isRecentlySuggested(task: NormalizedTask, now: Date): boolean {
  if (!task.lastSuggestedAt) return false;
  const suggestedAt = new Date(task.lastSuggestedAt);
  if (Number.isNaN(suggestedAt.getTime())) return false;
  const diffHours = (now.getTime() - suggestedAt.getTime()) / (1000 * 60 * 60);
  return diffHours <= recurrenceWindowHours(task.recurrence);
}

function computeBreakdown(
  task: NormalizedTask,
  params: RuntimeParams,
  weights: ScoreWeights
): ScoreBreakdown {
  const reasons: string[] = [];
  const priorityScore = (11 - task.priority) * weights.wPriority;
  reasons.push("priority weighting");

  const urgencyScore =
    daysBetween(params.currentTime, task.priorityUpdatedAt) * weights.wUrgency;
  reasons.push("urgency aging");

  const userEnergy = energyIndex[params.energyLevel];
  const taskEnergy = energyIndex[task.energyRequired];
  const delta = Math.abs(userEnergy - taskEnergy);
  const energyBase = delta === 0 ? 2 : delta === 1 ? 1 : 0;
  const energyScore = energyBase * weights.wEnergy;
  reasons.push("energy fit");

  const flowBonus =
    params.lastCompletedProject && task.projectId === params.lastCompletedProject
      ? 1.5 * weights.wFlow
      : 0;
  if (flowBonus > 0) reasons.push("project flow bonus");

  const suggestionPenalty = isRecentlySuggested(task, params.currentTime)
    ? -1 * weights.wSuggestion
    : 0;
  if (suggestionPenalty < 0) reasons.push("recent suggestion penalty");

  const totalScore =
    priorityScore +
    urgencyScore +
    energyScore +
    flowBonus +
    suggestionPenalty;

  return {
    priorityScore,
    urgencyScore,
    energyScore,
    durationMatch: durationMatchOf(task.duration, params.availableTime),
    flowBonus,
    suggestionPenalty,
    totalScore,
    reasons,
  };
}

function compareRankedTasks(a: RankedTask, b: RankedTask): number {
  if (b.breakdown.totalScore !== a.breakdown.totalScore) {
    return b.breakdown.totalScore - a.breakdown.totalScore;
  }
  if (a.task.priority !== b.task.priority) {
    return a.task.priority - b.task.priority;
  }
  const aUpdated = new Date(a.task.priorityUpdatedAt).getTime();
  const bUpdated = new Date(b.task.priorityUpdatedAt).getTime();
  if (aUpdated !== bUpdated) {
    return aUpdated - bUpdated;
  }
  return a.task.id.localeCompare(b.task.id);
}

export function rankTasks(
  tasks: NormalizedTask[],
  params: RuntimeParams,
  exclusions: ExclusionRecord[] = [],
  weights: ScoreWeights = DEFAULT_WEIGHTS
): RankResult {
  const runtimeContext = params.context?.trim().toLowerCase();
  const runtimeLocation = params.location?.trim().toLowerCase();
  const allExclusions = [...exclusions];
  const inProgressTask = tasks.find((task) => task.status === "in_progress");

  if (inProgressTask) {
    allExclusions.push({
      taskId: inProgressTask.id,
      reason: "in_progress_blocked",
      detail:
        "An in-progress task is active. Resolve it before requesting new recommendations.",
    });
    return {
      mode: "in_progress_block",
      top: [],
      exclusions: allExclusions,
      inProgressTask,
    };
  }

  const contextFiltered = tasks.filter((task) => {
    if (!runtimeContext) return true;
    if (task.contexts.includes(runtimeContext)) return true;
    allExclusions.push({
      taskId: task.id,
      reason: "context_mismatch",
      detail: `Task does not match runtime context '${runtimeContext}'.`,
    });
    return false;
  });

  const filtered = contextFiltered.filter((task) => {
    if (!runtimeLocation) return true;
    if (task.location === "anywhere") return true;
    if (task.location === runtimeLocation) return true;
    allExclusions.push({
      taskId: task.id,
      reason: "location_mismatch",
      detail: `Task requires '${task.location}' but current location is '${runtimeLocation}'.`,
    });
    return false;
  });

  const ranked = filtered
    .map((task) => ({
      task,
      breakdown: computeBreakdown(task, params, weights),
    }))
    .sort(
      (a, b) => compareByDurationFit(a, b, params.availableTime) || compareRankedTasks(a, b)
    )
    .slice(0, params.limit);

  return { mode: "recommendations", top: ranked, exclusions: allExclusions };
}
