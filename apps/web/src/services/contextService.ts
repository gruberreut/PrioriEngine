import { apiFetch } from "./apiFetch";

export interface ContextItem {
  id: string;
  name: string;
  slideIndex: number;
}

export function toContextItem(c: ContextItem): ContextItem {
  return { id: c.id, name: c.name, slideIndex: c.slideIndex };
}

export async function getContexts(signal?: AbortSignal): Promise<string[]> {
  const data = await apiFetch<ContextItem[]>("/api/contexts", { signal });
  return data.map((c) => c.name);
}

export async function getContextItems(signal?: AbortSignal): Promise<ContextItem[]> {
  const data = await apiFetch<ContextItem[]>("/api/contexts", { signal });
  return data.map(toContextItem);
}

// POST /api/contexts with a client-generated id. A taken name rejects with an
// ApiError whose code is "name_taken" and whose body holds the existing context.
export async function postContext(
  input: { id: string; name: string },
  signal?: AbortSignal,
): Promise<ContextItem> {
  const data = await apiFetch<ContextItem>("/api/contexts", { method: "POST", body: input, signal });
  return toContextItem(data);
}
