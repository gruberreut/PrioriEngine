export interface ContextItem {
  id: string;
  name: string;
  // Assigned by the server. null only on a context the client just created
  // and the server hasn't confirmed yet: the client doesn't predict it.
  slideIndex: number | null;
}

// What happened to a context create (documentation/techDesign/client-data-store/lld.md § 6).
export type CreateContextResult =
  | { status: "created"; context: ContextItem } // the optimistic row, with its final id
  | { status: "duplicate"; existing: ContextItem } // caught before sending
  | { status: "not_created"; reason: "list_not_loaded" }; // nothing sent; see createContext
