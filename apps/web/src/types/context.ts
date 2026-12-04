import type { ContextItem } from "../services/contextService";

// What happened to a context create (documentation/techDesign/client-data-store/lld.md § 6).
// Shared by data/contexts.ts, which returns it, and the components that call it.
export type CreateContextResult =
  | { status: "created"; context: ContextItem } // the optimistic row, with its final id
  | { status: "duplicate"; existing: ContextItem } // caught before sending
  | { status: "not_created"; reason: "list_not_loaded" }; // nothing sent; see createContext
