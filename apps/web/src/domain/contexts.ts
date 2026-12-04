import type { ContextItem } from "../services/contextService";

// Pure context rules, shared by data/ and components
// (documentation/techDesign/client-data-store/lld.md § 7).

// Trims the name and compares it exactly, as the server's (user_id, name)
// unique constraint does. Returns the matching context so the caller can select it.
export function isContextNameTaken(name: string, contexts: ContextItem[]): ContextItem | undefined {
  const trimmed = name.trim();
  return contexts.find((c) => c.name === trimmed);
}

// slideIndex runs from 0 to SLIDE_INDEX_COUNT - 1. Must match the server's
// count (apps/api/src/routes/contexts.ts).
const SLIDE_INDEX_COUNT = 8;

// The server's rule for a new context's slideIndex: one past the highest index,
// not the count, wrapping back to 0 (documentation/ARCHITECTURE.md § Context theming).
export function nextSlideIndex(contexts: ContextItem[]): number {
  const max = contexts.length > 0 ? Math.max(...contexts.map((c) => c.slideIndex)) : -1;
  return (max + 1) % SLIDE_INDEX_COUNT;
}
