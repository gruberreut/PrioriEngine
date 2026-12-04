import { apiFetch } from "./apiFetch";

export interface ContextItem {
  id: string;
  name: string;
  // Assigned by the server. null only on a context the client just created
  // and the server hasn't confirmed yet: the client doesn't predict it.
  slideIndex: number | null;
}

// A context as the API returns it: the whole database row, including
// server-only fields such as userId.
export type ContextRow = ContextItem & { [field: string]: unknown };

// Keeps only ContextItem's fields, so every row in the cache has the same shape
// whether it came from the list, a create or a name_taken body.
export function toContextItem(row: ContextRow): ContextItem {
  return { id: row.id, name: row.name, slideIndex: row.slideIndex };
}

export async function getContexts(signal?: AbortSignal): Promise<string[]> {
  const data = await apiFetch<ContextRow[]>("/api/contexts", { signal });
  return data.map((c) => c.name);
}

export async function getContextItems(signal?: AbortSignal): Promise<ContextItem[]> {
  const data = await apiFetch<ContextRow[]>("/api/contexts", { signal });
  return data.map(toContextItem);
}

// POST /api/contexts with a client-generated id. A taken name rejects with an
// ApiError whose code is "name_taken" and whose body holds the existing context.
export async function postContext(
  input: { id: string; name: string },
  signal?: AbortSignal,
): Promise<ContextItem> {
  const data = await apiFetch<ContextRow>("/api/contexts", { method: "POST", body: input, signal });
  return toContextItem(data);
}
