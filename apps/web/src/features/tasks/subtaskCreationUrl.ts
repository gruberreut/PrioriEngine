/** The task a new subtask is added under, carried in the creation page's URL. */
export interface SubtaskParent {
  id: string;
  title: string;
  /** YYYY-MM-DD: the parent's own due date, or the one it inherits. */
  dueDate: string | null;
}

export function buildSubtaskCreationUrl({ id, title, dueDate }: SubtaskParent): string {
  const searchParams = new URLSearchParams({ parentId: id, parentTitle: title });
  if (dueDate) searchParams.set("parentDueDate", dueDate);
  return `/tasks/new?${searchParams}`;
}

/** Null when the page was opened to add a task with no parent. */
export function readSubtaskParent(searchParams: URLSearchParams): SubtaskParent | null {
  const id = searchParams.get("parentId");
  if (!id) return null;
  return {
    id,
    title: searchParams.get("parentTitle") ?? "",
    dueDate: searchParams.get("parentDueDate"),
  };
}
