import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { getContextItems, postContext, toContextItem, type ContextItem, type ContextRow } from "../services/contextService";
import type { ApiError } from "../services/apiFetch";
import { isContextNameTaken } from "../domain/contexts";
import type { CreateContextResult } from "../types/context";
import { retryOnceOnNetworkError } from "./core/queryClient";
import { createScope } from "./core/scopes";

// Contexts in the client data store (documentation/techDesign/client-data-store/lld.md § 6).
//
// Invalidation table
//   create: appends to contextKeys.all optimistically, invalidates nothing
//           (except after a name_taken with no existing row, see onError).
//
// Contexts load once per session: every change goes through this module, so
// the list never goes stale. `Infinity` rather than 'static', so the failure
// dialog's invalidateQueries() still refetches it (§ 3).

export type { ContextItem, CreateContextResult };

export const contextKeys = {
  all: ["contexts"] as const, // the list query
  create: ["contexts", "create"] as const, // the mutation key
};

const STABLE_EMPTY_CONTEXTS_WHILE_LOADING: ContextItem[] = [];

// Server order. A context the server hasn't confirmed has no slideIndex yet
// and goes last; the sort is stable, so unconfirmed ones keep creation order.
function sortBySlideIndex(contexts: ContextItem[]): ContextItem[] {
  return [...contexts].sort((a, b) => (a.slideIndex ?? Infinity) - (b.slideIndex ?? Infinity));
}

// Adds the row, or replaces the row with the same id, then re-sorts.
function upsert(contexts: ContextItem[] | undefined, row: ContextItem): ContextItem[] {
  const others = (contexts ?? []).filter((c) => c.id !== row.id);
  return sortBySlideIndex([...others, row]);
}

// ---- Merge map ----
// After name_taken, a create is merged into the existing context: the optimistic
// id maps to the existing one. One map per QueryClient, so each test and story
// starts empty and the map is discarded with its client.

const mergesByClient = new WeakMap<QueryClient, Map<string, string>>();

// Records that fromId now means toId, in this client's merge map.
function recordContextMerge(queryClient: QueryClient, fromId: string, toId: string): void {
  let merges = mergesByClient.get(queryClient);
  if (!merges) {
    merges = new Map();
    mergesByClient.set(queryClient, merges);
  }
  merges.set(fromId, toId);
}

// Same name means the same context: drops the optimistic row, adds the existing
// context if the list doesn't have it yet, and points the optimistic id at it.
function mergeDuplicateContext(queryClient: QueryClient, optimisticId: string, existing: ContextItem): void {
  recordContextMerge(queryClient, optimisticId, existing.id);
  queryClient.setQueryData<ContextItem[]>(contextKeys.all, (prev) => {
    const withoutOptimistic = (prev ?? []).filter((c) => c.id !== optimisticId);
    return withoutOptimistic.some((c) => c.id === existing.id)
      ? withoutOptimistic
      : sortBySlideIndex([...withoutOptimistic, existing]);
  });
}

export function resolveContextId(queryClient: QueryClient, id: string): string {
  return mergesByClient.get(queryClient)?.get(id) ?? id;
}

export function useResolveContextId(): (id: string) => string {
  const queryClient = useQueryClient();
  return useCallback((id: string) => resolveContextId(queryClient, id), [queryClient]);
}

// ---- Reading ----

// isLoaded stays false after a failed load: there's no list until the failure dialog's refresh reloads it.
export function useContexts(): { contexts: ContextItem[]; isLoaded: boolean } {
  const { data } = useQuery({
    queryKey: contextKeys.all,
    queryFn: async ({ signal }) => sortBySlideIndex(await getContextItems(signal)),
    staleTime: Infinity,
    gcTime: Infinity,
  });
  return { contexts: data ?? STABLE_EMPTY_CONTEXTS_WHILE_LOADING, isLoaded: data !== undefined };
}

// ---- Creating ----

interface CreateContextVariables {
  id: string;
  name: string;
}

function existingFromNameTaken(error: ApiError): ContextItem | undefined {
  const body = error.body as { context?: ContextRow } | undefined;
  return body?.context ? toContextItem(body.context) : undefined;
}

export function useCreateContext(): {
  createContext(name: string): CreateContextResult;
  isSending: boolean;
  nameTakenOnServer: string | null;
  reset(): void;
} {
  const queryClient = useQueryClient();

  const mutation = useMutation<ContextItem, ApiError, CreateContextVariables>({
    mutationKey: contextKeys.create,
    scope: createScope,
    retry: retryOnceOnNetworkError,
    meta: { expectedErrors: ["name_taken"] },
    mutationFn: (variables) => postContext(variables),
    onMutate: async ({ id, name }) => {
      // Cancel any list fetch in flight first: its response was read before this
      // context existed, and landing after the write below would wipe the new row.
      await queryClient.cancelQueries({ queryKey: contextKeys.all });
      // No slideIndex until the server assigns it in onSuccess.
      queryClient.setQueryData<ContextItem[]>(contextKeys.all, (prev) =>
        upsert(prev, { id, name, slideIndex: null }),
      );
    },
    onSuccess: (saved) => {
      queryClient.setQueryData<ContextItem[]>(contextKeys.all, (prev) => upsert(prev, saved));
    },
    onError: (error, { id }) => {
      // A technical error does nothing here: the failure dialog's refresh removes the row.
      if (error.code !== "name_taken") return;
      const existing = existingFromNameTaken(error);
      if (!existing) {
        // Nothing to merge into: drop the row the server never stored, and refetch
        // the list to pick up the context that holds the name.
        queryClient.setQueryData<ContextItem[]>(contextKeys.all, (prev) => prev?.filter((c) => c.id !== id));
        void queryClient.invalidateQueries({ queryKey: contextKeys.all });
        return;
      }
      mergeDuplicateContext(queryClient, id, existing);
    },
  });

  const { mutate, reset } = mutation;

  const createContext = useCallback(
    (rawName: string): CreateContextResult => {
      const contexts = queryClient.getQueryData<ContextItem[]>(contextKeys.all);
      // Not before the list is cached: cancelQueries would cancel the first fetch,
      // leaving a list of just the new context. Nothing for the caller to do: a
      // loading list arrives by itself, and a failed load already opened the
      // failure dialog, whose refresh reloads it. A result rather than a throw: a
      // throw from an event handler reaches neither the dialog nor this return value.
      if (!contexts) return { status: "not_created", reason: "list_not_loaded" };

      const name = rawName.trim();
      const existing = isContextNameTaken(name, contexts);
      if (existing) return { status: "duplicate", existing };

      const id = crypto.randomUUID();
      mutate({ id, name });
      return { status: "created", context: { id, name, slideIndex: null } };
    },
    [queryClient, mutate],
  );

  const nameTakenOnServer = mutation.error ? (existingFromNameTaken(mutation.error)?.name ?? null) : null;

  return {
    createContext,
    isSending: mutation.isPending && !mutation.isPaused,
    nameTakenOnServer,
    reset,
  };
}
