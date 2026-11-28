import type { ContextItem } from "../services/contextService";

// Pure context rules, shared by data/ and components
// (documentation/techDesign/client-data-store/lld.md § 7).

// Trims the name and compares it exactly, as the server's (user_id, name)
// unique constraint does. Returns the matching context so the caller can select it.
export function isContextNameTaken(name: string, contexts: ContextItem[]): ContextItem | undefined {
  const trimmed = name.trim();
  return contexts.find((c) => c.name === trimmed);
}
