# Naming

Examples for the rules in `AGENTS.md` § Names in code. Unclear names have been a recurring review finding.

- **A function or constant is named for what it does or is for:** `recordContextMerge(queryClient, fromId, toId)`, not `mergesFor(queryClient)`, which reads as "merge the QueryClient"; `STABLE_EMPTY_CONTEXTS_WHILE_LOADING`, not `NO_CONTEXTS`.
- **A result or status names what happened, from the caller's side:** `{ status: "not_created", reason: "list_not_loaded" }`, not `"not_ready"`, which doesn't say whether the call succeeded, failed or is still pending.
- **A boolean names the condition it checks:** `isLoaded` (the list is in the cache), not a nearby state that only sometimes matches it.
- **A word that fits anything needs a qualifier:** `data`, `info`, `handle`, `process`, `ready` and `state` don't say which one.
- **An entity has one name in every layer:** DB tables and columns, API routes and types, web types and components. `task` in the API isn't `item` in the UI. Text users see can differ from the code name. Renaming an entity is one coordinated pass across all layers, not a gradual drift.
- **A clear name beats a comment explaining an unclear one:** when a name, a type or an extracted function can say what a comment says, change the code and drop the comment. Fewer comments because the code says it is an improvement. Comments are for what code can't say, such as why a choice was made.
