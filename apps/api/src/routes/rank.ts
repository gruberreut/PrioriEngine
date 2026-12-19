import type { IncomingMessage, ServerResponse } from "node:http";
import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "../db/schema.js";
import { contexts as contextsTable } from "../db/schema.js";
import { rankFromPayload } from "@priori/engine";
import type { NormalizedTask, RawTask, RuntimeParams } from "@priori/engine";
import { json, readBody } from "../lib/http.js";
import { isPositiveNumber, parseJsonObject } from "../lib/validation.js";
import { groupTasksByParent, queryTasks, type TaskResponse } from "../db/queries.js";

type Db = NodePgDatabase<typeof schema>;
type TaskRow = typeof schema.tasks.$inferSelect;

// The engine inherits a field from the parent only when it's omitted
// (undefined): null or [] would count as set and block inheritance.
// So an unset due date or context is left out, not sent as empty.
// lastSuggestedAt stays null: it's per task, never inherited.
function toEngineTask(row: TaskRow, contextNameById: Map<string, string>): RawTask {
  const contextName = row.contextId === null ? undefined : contextNameById.get(row.contextId);
  return {
    id: row.id,
    title: row.title,
    priority: row.priority,
    priorityUpdatedAt: row.priorityUpdatedAt.toISOString(),
    ...(row.dueDate && { dueDate: row.dueDate.toISOString() }),
    duration: row.duration,
    energyRequired: row.energyRequired as RawTask["energyRequired"],
    location: row.location,
    ...(contextName && { contexts: [contextName] }),
    parentId: row.parentId,
    status: row.status as RawTask["status"],
    lastSuggestedAt: row.lastSuggestedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

// The engine fills an inherited value into the task's own field. Responses keep
// the two apart, as every other task response does (toTaskResponses).
function withOwnAndInheritedValues(rankedTask: NormalizedTask, taskById: Map<string, TaskResponse>) {
  const { dueDate, inheritedDueDate, contextId, inheritedContextId, hasChildren } = taskById.get(rankedTask.id)!;
  return { ...rankedTask, dueDate, inheritedDueDate, contextId, inheritedContextId, hasChildren };
}

type RequestedRankParams = Omit<RuntimeParams, "currentTime">;

const ENERGY_LEVELS: unknown[] = ["low", "medium", "high"];
const LOCATIONS: unknown[] = ["home", "in-person", "anywhere"];

const RANK_PARAM_CHECKS: Record<string, (value: unknown) => boolean> = {
  availableTime: isPositiveNumber,
  energyLevel: (value) => ENERGY_LEVELS.includes(value),
  context: (value) => typeof value === "string",
  location: (value) => LOCATIONS.includes(value),
  explain: (value) => typeof value === "boolean",
  limit: (value) => isPositiveNumber(value) && Number.isInteger(value),
};

/** The name of the first invalid parameter, or undefined. An omitted one is valid: it gets its default. */
function findInvalidRankParam(body: Record<string, unknown>): string | undefined {
  return Object.keys(RANK_PARAM_CHECKS).find(
    (name) => body[name] !== undefined && !RANK_PARAM_CHECKS[name]!(body[name])
  );
}

const NUMERIC_PARAM_REQUIREMENTS: Record<string, string> = {
  availableTime: "a number above 0",
  limit: "a whole number above 0",
};

function invalidRankParamMessage(name: string): string {
  const requirement = NUMERIC_PARAM_REQUIREMENTS[name];
  if (!requirement) return `Invalid ${name}`;
  return `${name} must be ${requirement}. Only numeric values are accepted; strings containing numbers are rejected.`;
}

export function createRankHandler(db: Db, userId: string) {
  return async (
    req: IncomingMessage,
    res: ServerResponse,
    pathname: string,
    method: string
  ): Promise<boolean> => {
    if (method === "POST" && pathname === "/api/rank") {
      try {
        const body = parseJsonObject(await readBody(req));
        if (!body) {
          json(res, 400, { error: "Invalid request body" });
          return true;
        }
        const invalidField = findInvalidRankParam(body);
        if (invalidField) {
          json(res, 400, { error: invalidRankParamMessage(invalidField), code: "invalid_rank_param", field: invalidField });
          return true;
        }
        const requestedParams = body as Partial<RequestedRankParams>;

        const [taskRows, contextRows] = await Promise.all([
          queryTasks(db, userId),
          db.select().from(contextsTable).where(eq(contextsTable.userId, userId)),
        ]);

        const contextNameById = new Map(contextRows.map((c) => [c.id, c.name]));

        const rawTaskById = new Map<string, RawTask>(
          taskRows.map((row) => [row.id, toEngineTask(row, contextNameById)])
        );

        // DB rows only carry parentId; reconstruct the nested `children` tree
        // flattenTaskTree expects before handing off to the engine.
        const childrenByParentId = groupTasksByParent(taskRows);
        const attachChildren = (parentId: string | null): RawTask[] =>
          (childrenByParentId.get(parentId) ?? []).map((row) => {
            const node = rawTaskById.get(row.id)!;
            node.children = attachChildren(row.id);
            return node;
          });

        const rawTasks: RawTask[] = attachChildren(null);

        const params: RuntimeParams = {
          currentTime: new Date(),
          availableTime: requestedParams.availableTime ?? 30,
          energyLevel: requestedParams.energyLevel ?? "medium",
          context: requestedParams.context,
          location: requestedParams.location,
          explain: requestedParams.explain ?? false,
          limit: requestedParams.limit ?? 3,
        };

        const result = rankFromPayload(rawTasks, params);
        const taskById = new Map(taskRows.map((row) => [row.id, row]));
        json(res, 200, {
          ...result,
          top: result.top.map((ranked) => ({ ...ranked, task: withOwnAndInheritedValues(ranked.task, taskById) })),
          ...(result.inProgressTask && {
            inProgressTask: withOwnAndInheritedValues(result.inProgressTask, taskById),
          }),
        });
      } catch {
        json(res, 500, { error: "Database error" });
      }
      return true;
    }

    return false;
  };
}
