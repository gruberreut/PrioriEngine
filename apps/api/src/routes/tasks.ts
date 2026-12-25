import type { IncomingMessage, ServerResponse } from "node:http";
import { randomUUID } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "../db/schema.js";
import { contexts as contextsTable, tasks as tasksTable } from "../db/schema.js";
import { isUuid } from "../lib/validation.js";
import { json, readBody, setCorsHeaders } from "../lib/http.js";
import { groupTasksByParent, loadTaskResponses, ownOrInheritedValues, queryTasks, toTaskResponses } from "../db/queries.js";

type Db = NodePgDatabase<typeof schema>;

function collectDescendantIds(
  rootId: string,
  grouped: Map<string | null, { id: string }[]>
): string[] {
  const ids: string[] = [rootId];
  const queue = [rootId];
  while (queue.length) {
    const current = queue.pop()!;
    for (const child of grouped.get(current) ?? []) {
      ids.push(child.id);
      queue.push(child.id);
    }
  }
  return ids;
}

/** True if a subtask of `parentId` would inherit this value (a due date or a context) from any of its ancestors. */
async function hasInheritedValue(
  db: Db,
  userId: string,
  parentId: string | null,
  inheritedColumn: "dueDate" | "contextId"
): Promise<boolean> {
  // Nothing in the schema prevents a parent cycle, so stop at a repeated ancestor.
  const visitedIds = new Set<string>();
  let ancestorId = parentId;
  while (ancestorId && !visitedIds.has(ancestorId)) {
    visitedIds.add(ancestorId);
    const [ancestor] = await db
      .select({ inheritedValue: tasksTable[inheritedColumn], parentId: tasksTable.parentId })
      .from(tasksTable)
      .where(and(eq(tasksTable.id, ancestorId), eq(tasksTable.userId, userId)));
    if (!ancestor) return false;
    if (ancestor.inheritedValue) return true;
    ancestorId = ancestor.parentId;
  }
  return false;
}

/** True if `parentId` is another task of this user's, so a new task with `taskId` can go under it. */
async function isValidParent(db: Db, userId: string, taskId: string, parentId: unknown): Promise<boolean> {
  if (!isUuid(parentId) || parentId === taskId) return false;
  const [parent] = await db
    .select({ id: tasksTable.id })
    .from(tasksTable)
    .where(and(eq(tasksTable.id, parentId), eq(tasksTable.userId, userId)));
  return parent !== undefined;
}

/** True if `contextId` is one of this user's contexts. */
async function isUsersContext(db: Db, userId: string, contextId: unknown): Promise<boolean> {
  if (!isUuid(contextId)) return false;
  const [context] = await db
    .select({ id: contextsTable.id })
    .from(contextsTable)
    .where(and(eq(contextsTable.id, contextId), eq(contextsTable.userId, userId)));
  return context !== undefined;
}

export function createTasksHandler(db: Db, devUserId: string) {
  return async (
    req: IncomingMessage,
    res: ServerResponse,
    pathname: string,
    method: string
  ): Promise<boolean> => {
    const splitMatch = pathname.match(/^\/api\/tasks\/([^/]+)\/split$/);

    if (method === "POST" && splitMatch) {
      try {
        const taskId = splitMatch[1];
        const body = JSON.parse(await readBody(req)) as Record<string, unknown>;
        const splitTitle = String(body.title ?? "").trim();
        if (!splitTitle) {
          json(res, 400, { error: "Title is required" });
          return true;
        }
        const result = await db.transaction(async (tx) => {
          const [original] = await tx.select().from(tasksTable).where(eq(tasksTable.id, taskId));
          if (!original) throw Object.assign(new Error("Task not found"), { code: "NOT_FOUND" });

          const newParentId = randomUUID();
          const siblingId = randomUUID();

          const [parent] = await tx.insert(tasksTable).values({
            id: newParentId,
            userId: devUserId,
            parentId: original.parentId,
            contextId: original.contextId,
            title: splitTitle,
            priority: original.priority,
            priorityUpdatedAt: new Date(),
            dueDate: original.dueDate,
            duration: original.duration,
            energyRequired: original.energyRequired,
            location: original.location,
          }).returning();

          const [updatedOriginal] = await tx
            .update(tasksTable)
            .set({ parentId: newParentId, updatedAt: new Date() })
            .where(eq(tasksTable.id, taskId))
            .returning();

          const [sibling] = await tx.insert(tasksTable).values({
            id: siblingId,
            userId: devUserId,
            parentId: newParentId,
            contextId: original.contextId,
            title: "",
            priority: original.priority,
            priorityUpdatedAt: new Date(),
            duration: original.duration,
            energyRequired: original.energyRequired,
            location: original.location,
          }).returning();

          const [parentResponse, originalResponse, siblingResponse] = await loadTaskResponses(tx, devUserId, [
            parent!,
            updatedOriginal!,
            sibling!,
          ]);
          return { parent: parentResponse, original: originalResponse, sibling: siblingResponse };
        });
        json(res, 200, result);
      } catch (err: unknown) {
        if ((err as { code?: string }).code === "NOT_FOUND") {
          json(res, 404, { error: "Task not found" });
        } else {
          json(res, 400, { error: "Bad request" });
        }
      }
      return true;
    }

    const snoozeMatch = pathname.match(/^\/api\/tasks\/([^/]+)\/snooze$/);

    if (method === "POST" && snoozeMatch) {
      const taskId = snoozeMatch[1];
      try {
        // One transaction, so a failed read never reports a saved change as failed.
        const snoozedTask = await db.transaction(async (tx) => {
          const [updated] = await tx
            .update(tasksTable)
            .set({
              // Snoozing an in-progress task un-blocks ranking by returning
              // it to the normal candidate pool; any other status is left
              // untouched (a pending task snoozed directly stays pending).
              status: sql`CASE WHEN ${tasksTable.status} = 'in_progress' THEN 'pending' ELSE ${tasksTable.status} END`,
              lastSuggestedAt: new Date(),
              updatedAt: new Date(),
            })
            .where(eq(tasksTable.id, taskId))
            .returning();
          return updated && (await loadTaskResponses(tx, updated.userId, [updated]))[0];
        });
        if (!snoozedTask) {
          json(res, 404, { error: "Task not found" });
        } else {
          json(res, 200, snoozedTask);
        }
      } catch {
        json(res, 400, { error: "Bad request" });
      }
      return true;
    }

    const taskMatch = pathname.match(/^\/api\/tasks\/([^/]+)$/);

    if (method === "DELETE" && taskMatch) {
      const taskId = taskMatch[1];
      try {
        const bodyText = await readBody(req);
        const body = bodyText ? (JSON.parse(bodyText) as Record<string, unknown>) : {};
        const requestedAction = body.childAction;
        if (requestedAction !== undefined && requestedAction !== "delete" && requestedAction !== "reparent") {
          json(res, 400, { error: "Invalid childAction" });
          return true;
        }

        const found = await db.transaction(async (tx) => {
          // One query, so the task and its ancestors come from the same moment
          // even if another delete commits in between.
          const rows = await tx.select().from(tasksTable).where(eq(tasksTable.userId, devUserId));
          const target = rows.find((row) => row.id === taskId);
          if (!target) return false;

          const grouped = groupTasksByParent(rows);
          const directChildren = grouped.get(taskId) ?? [];

          if (directChildren.length > 0) {
            const childAction = (requestedAction as "delete" | "reparent" | undefined) ?? "reparent";
            if (childAction === "delete") {
              const idsToDelete = collectDescendantIds(taskId, grouped);
              await tx.delete(tasksTable).where(inArray(tasksTable.id, idsToDelete));
              return true;
            }
            for (const child of toTaskResponses(directChildren, rows)) {
              await tx.update(tasksTable).set(ownOrInheritedValues(child)).where(eq(tasksTable.id, child.id));
            }
            await tx
              .update(tasksTable)
              .set({ parentId: null, updatedAt: new Date() })
              .where(eq(tasksTable.parentId, taskId));
          }

          await tx.delete(tasksTable).where(eq(tasksTable.id, taskId));
          return true;
        });

        if (!found) {
          json(res, 404, { error: "Task not found" });
        } else {
          setCorsHeaders(res);
          res.writeHead(204);
          res.end();
        }
      } catch {
        json(res, 400, { error: "Bad request" });
      }
      return true;
    }

    if (method === "PUT" && taskMatch) {
      const taskId = taskMatch[1];
      try {
        const body = JSON.parse(await readBody(req)) as Record<string, unknown>;
        const status = String(body.status ?? "");
        if (!["pending", "in_progress", "completed"].includes(status)) {
          json(res, 400, { error: "Invalid status" });
          return true;
        }
        const result = await db.transaction(async (tx) => {
          const [updated] = await tx
            .update(tasksTable)
            .set({ status, updatedAt: new Date() })
            .where(eq(tasksTable.id, taskId))
            .returning();
          if (!updated) return null;

          const autoCompletedAncestors: (typeof updated)[] = [];

          if (status === "completed") {
            let currentParentId = updated.parentId;
            while (currentParentId) {
              // Re-fetched every iteration (not hoisted above the loop) because a
              // prior loop turn may have just completed one of these siblings.
              const rows = await tx.select().from(tasksTable).where(eq(tasksTable.userId, updated.userId));
              const grouped = groupTasksByParent(rows);
              const siblings = grouped.get(currentParentId) ?? [];
              const allComplete = siblings.length > 0 && siblings.every((s) => s.status === "completed");
              if (!allComplete) break;

              const [updatedParent] = await tx
                .update(tasksTable)
                .set({ status: "completed", updatedAt: new Date() })
                .where(eq(tasksTable.id, currentParentId))
                .returning();
              if (!updatedParent) break;
              autoCompletedAncestors.push(updatedParent);
              currentParentId = updatedParent.parentId;
            }
          }

          const [task, ...ancestorResponses] = await loadTaskResponses(tx, updated.userId, [
            updated,
            ...autoCompletedAncestors,
          ]);
          return { task, autoCompletedAncestors: ancestorResponses };
        });

        if (!result) {
          json(res, 404, { error: "Task not found" });
        } else {
          json(res, 200, result);
        }
      } catch {
        json(res, 400, { error: "Bad request" });
      }
      return true;
    }

    if (method === "GET" && taskMatch) {
      const taskId = taskMatch[1];
      try {
        const task = (await queryTasks(db, devUserId)).find((t) => t.id === taskId);
        if (!task) {
          json(res, 404, { error: "Task not found", code: "task_not_found" });
        } else {
          json(res, 200, task);
        }
      } catch {
        json(res, 500, { error: "Database error" });
      }
      return true;
    }

    if (method === "GET" && pathname === "/api/tasks") {
      try {
        const { searchParams } = new URL(req.url ?? "/", "http://localhost");
        const status = searchParams.get("status") ?? undefined;
        if (status && !["pending", "in_progress", "completed"].includes(status)) {
          json(res, 400, { error: "Invalid status" });
          return true;
        }
        const rows = await queryTasks(db, devUserId, { status });
        json(res, 200, rows);
      } catch {
        json(res, 500, { error: "Database error" });
      }
      return true;
    }

    if (method === "POST" && pathname === "/api/tasks") {
      try {
        const body = JSON.parse(await readBody(req)) as Record<string, unknown>;
        const title = String(body.title ?? "").trim();
        if (!title) {
          json(res, 400, { error: "Title is required" });
          return true;
        }
        const id = String(body.id);
        const parentId = (body.parentId as string | undefined) ?? null;
        if (parentId !== null && !(await isValidParent(db, devUserId, id, parentId))) {
          json(res, 400, { error: "Parent task not found", code: "invalid_parent" });
          return true;
        }
        const requestedContextId = body.contextId ?? null;
        if (requestedContextId !== null && !(await isUsersContext(db, devUserId, requestedContextId))) {
          json(res, 400, { error: "Context not found", code: "invalid_context" });
          return true;
        }
        const contextId = requestedContextId as string | null;
        if (!contextId && !(await hasInheritedValue(db, devUserId, parentId, "contextId"))) {
          json(res, 400, { error: "A task needs a context, its own or an ancestor's", code: "context_required" });
          return true;
        }
        const priority = Number(body.priority);
        const dueDate = body.dueDate ? new Date(String(body.dueDate)) : null;
        // The engine never ranks a priority-1 task with no own or inherited due date.
        if (priority === 1 && !dueDate && !(await hasInheritedValue(db, devUserId, parentId, "dueDate"))) {
          json(res, 400, { error: "Priority 1 requires a due date", code: "due_date_required" });
          return true;
        }
        // One transaction, so a failed read never reports a saved task as failed.
        const createdTask = await db.transaction(async (tx) => {
          const [created] = await tx.insert(tasksTable).values({
            id,
            userId: devUserId,
            parentId,
            contextId,
            title,
            priority,
            dueDate,
            duration: Number(body.duration),
            energyRequired: String(body.energyRequired),
            location: String(body.location ?? "anywhere"),
          }).returning();
          return (await loadTaskResponses(tx, devUserId, [created!]))[0];
        });
        json(res, 201, createdTask);
      } catch {
        json(res, 400, { error: "Bad request" });
      }
      return true;
    }

    return false;
  };
}
