const URGENT_PRIORITY = 1;

/** The server rejects an urgent task with no due date of its own or an ancestor's. */
export function requiresDueDate(priority: number): boolean {
  return priority === URGENT_PRIORITY;
}
