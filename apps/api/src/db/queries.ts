import { and, eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "./schema.js";
import { tasks } from "./schema.js";

type Db = NodePgDatabase<typeof schema>;

export async function queryTasks(db: Db, userId: string, options?: { status?: string }) {
  const conditions = [eq(tasks.userId, userId)];
  if (options?.status) conditions.push(eq(tasks.status, options.status));
  const rows = await db.select().from(tasks).where(and(...conditions));
  const grouped = groupTasksByParent(rows);
  return rows.map((row) => ({ ...row, hasChildren: grouped.has(row.id) }));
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

/** The nearest due date above a task: its parent's, or else the next ancestor's that has one. */
export function findInheritedDueDate(
  task: { parentId: string | null },
  tasks: { id: string; parentId: string | null; dueDate: Date | null }[]
): Date | null {
  const tasksById = new Map(tasks.map((t) => [t.id, t]));
  // Nothing in the schema prevents a parent cycle, so stop at a repeated ancestor.
  const visitedIds = new Set<string>();
  let ancestorId = task.parentId;
  while (ancestorId && !visitedIds.has(ancestorId)) {
    visitedIds.add(ancestorId);
    const ancestor = tasksById.get(ancestorId);
    if (!ancestor) return null;
    if (ancestor.dueDate) return ancestor.dueDate;
    ancestorId = ancestor.parentId;
  }
  return null;
}
