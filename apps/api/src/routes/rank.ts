import type { IncomingMessage, ServerResponse } from "node:http";
import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "../db/schema.js";
import { contexts as contextsTable } from "../db/schema.js";
import { rankFromPayload } from "@priori/engine";
import type { RawTask, RuntimeParams } from "@priori/engine";
import { json, readBody } from "../lib/http.js";
import { groupTasksByParent, queryTasks } from "../db/queries.js";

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

export function createRankHandler(db: Db, userId: string) {
  return async (
    req: IncomingMessage,
    res: ServerResponse,
    pathname: string,
    method: string
  ): Promise<boolean> => {
    if (method === "POST" && pathname === "/api/rank") {
      try {
        const [bodyText, taskRows, contextRows] = await Promise.all([
          readBody(req),
          queryTasks(db, userId),
          db.select().from(contextsTable).where(eq(contextsTable.userId, userId)),
        ]);

        const body = JSON.parse(bodyText) as Record<string, unknown>;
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
          availableTime: Number(body.availableTime ?? 30),
          energyLevel: (body.energyLevel as RuntimeParams["energyLevel"]) ?? "medium",
          context: body.context as string | undefined,
          location: body.location as string | undefined,
          explain: Boolean(body.explain ?? false),
          limit: Number(body.limit ?? 3),
        };

        const result = rankFromPayload(rawTasks, params);
        if (result.mode === "in_progress_block" && result.inProgressTask) {
          const row = taskRows.find((t) => t.id === result.inProgressTask!.id);
          json(res, 200, {
            ...result,
            inProgressTask: { ...result.inProgressTask, hasChildren: row?.hasChildren ?? false },
          });
        } else {
          json(res, 200, result);
        }
      } catch {
        json(res, 400, { error: "Invalid request body" });
      }
      return true;
    }

    return false;
  };
}
