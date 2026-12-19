import type { Task } from "../types/task";

const URGENT_PRIORITY = 1;

/** The server rejects an urgent task with no due date of its own or an ancestor's. */
export function requiresDueDate(priority: number): boolean {
  return priority === URGENT_PRIORITY;
}

export function ownOrInheritedDueDate(task: Pick<Task, "dueDate" | "inheritedDueDate">): string | null {
  return task.dueDate ?? task.inheritedDueDate;
}

export function ownOrInheritedContextId(task: Pick<Task, "contextId" | "inheritedContextId">): string | null {
  return task.contextId ?? task.inheritedContextId;
}
