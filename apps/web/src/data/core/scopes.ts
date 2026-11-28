// The one scope shared by every create that can reference another entity, or
// be referenced by one (context create and task create). TanStack sends
// mutations in the same scope one after another, so a task never reaches the
// server before its context exists (documentation/techDesign/client-data-store/lld.md § 5).
export const createScope = { id: "create" };
