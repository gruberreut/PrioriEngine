import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "./schema.js";
import { tasks } from "./schema.js";

type Db = NodePgDatabase<typeof schema>;
type TaskRow = typeof tasks.$inferSelect;

/** A task as the API returns it. The inherited values are read-only, and sent even when the task has its own. */
export interface TaskResponse extends TaskRow {
  inheritedDueDate: Date | null;
  inheritedContextId: string | null;
  hasChildren: boolean;
}

/** `allUserTasks` must include every ancestor and child of `rows`, so pass all the user's tasks. */
export function toTaskResponses(rows: TaskRow[], allUserTasks: TaskRow[]): TaskResponse[] {
  const tasksById = new Map(allUserTasks.map((task) => [task.id, task]));
  const grouped = groupTasksByParent(allUserTasks);
  return rows.map((row) => ({
    ...row,
    inheritedDueDate: findInheritedValue(row, tasksById, (ancestor) => ancestor.dueDate),
    inheritedContextId: findInheritedValue(row, tasksById, (ancestor) => ancestor.contextId),
    hasChildren: grouped.has(row.id),
  }));
}

/** Every value a task can inherit, as it applies to this task. Saving them on it makes them its own. */
export function ownOrInheritedValues(task: TaskResponse): Pick<TaskRow, "dueDate" | "contextId"> {
  return {
    dueDate: task.dueDate ?? task.inheritedDueDate,
    contextId: task.contextId ?? task.inheritedContextId,
  };
}

/** Loads what the rows' inherited values depend on, then builds their responses. */
export async function loadTaskResponses(
  db: Pick<Db, "select">,
  userId: string,
  rows: TaskRow[]
): Promise<TaskResponse[]> {
  const allUserTasks = await db.select().from(tasks).where(eq(tasks.userId, userId));
  return toTaskResponses(rows, allUserTasks);
}

export async function queryTasks(db: Db, userId: string, options?: { status?: string }): Promise<TaskResponse[]> {
  const allUserTasks = await db.select().from(tasks).where(eq(tasks.userId, userId));
  const rows = options?.status ? allUserTasks.filter((task) => task.status === options.status) : allUserTasks;
  return toTaskResponses(rows, allUserTasks);
}

export function groupTasksByParent<T extends { id: string; parentId: string | null }>(
  rows: T[]
): Map<string | null, T[]> {
  const grouped = new Map<string | null, T[]>();

  for (const row of rows) {
    const children = grouped.get(row.parentId);
    if (children) {
      children.push(row);
    } else {
      grouped.set(row.parentId, [row]);
    }
  }

  return grouped;
}

/** The value of the nearest ancestor that has one: the parent's, or else the next one up. */
function findInheritedValue<Task extends { parentId: string | null }, Value>(
  task: { parentId: string | null },
  tasksById: Map<string, Task>,
  getValue: (ancestor: Task) => Value | null
): Value | null {
  // Nothing in the schema prevents a parent cycle, so stop at a repeated ancestor.
  const visitedIds = new Set<string>();
  let ancestorId = task.parentId;
  while (ancestorId && !visitedIds.has(ancestorId)) {
    visitedIds.add(ancestorId);
    const ancestor = tasksById.get(ancestorId);
    if (!ancestor) return null;
    const value = getValue(ancestor);
    if (value !== null) return value;
    ancestorId = ancestor.parentId;
  }
  return null;
}
