import { useCallback } from "react";
import { useMutation, useMutationState, useQuery, useQueryClient } from "@tanstack/react-query";
import { createTask as postTask } from "../services/taskCreationService";
import { getTask } from "../services/taskService";
import type { CreateTaskPayload, Task } from "../types/task";
import type { ApiError } from "../services/apiFetch";
import { resolveContextId } from "./contexts";
import { createScope } from "./core/scopes";

// Tasks in the client data store (documentation/techDesign/client-data-store/lld.md § 9).
// Create and reading one task for now: the tasks list and the other mutations
// come with task § 30, so pages that list tasks still fetch on their own.
//
// Invalidation table
//   create: changes no cached task. It gives its parent hasChildren, which
//           no reader of a single task uses.
//
// Task creates are kept in the mutation cache for the whole session (gcTime:
// Infinity), so useTasksCreatedSince can list them. Fine while the user is the
// only one changing their tasks; revisit with collaboration. Nothing else reads
// the mutation cache, so this doesn't affect ranking or any query.

export const taskKeys = {
  create: ["tasks", "create"] as const, // the mutation key
  one: (id: string | null) => ["tasks", "one", id] as const,
};

const TASK_NOT_FOUND = "task_not_found";
const TASK_FRESH_MS = 60_000; // client-data-store hld.md § Cache behaviour

// `task` is undefined while loading, when loading failed, when it isn't found, and when `id` is null.
export function useTask(id: string | null): { task: Task | undefined; isNotFound: boolean; loadFailed: boolean } {
  const { data, error } = useQuery({
    queryKey: taskKeys.one(id),
    queryFn: ({ signal }) => getTask(id!, signal),
    enabled: id !== null,
    staleTime: TASK_FRESH_MS,
    // Dropped once unread, so a page that opens later never shows a task that
    // was changed or deleted since. Until § 30, those calls bypass the store
    // and can't invalidate it.
    gcTime: 0,
    meta: { expectedErrors: [TASK_NOT_FOUND] },
  });
  const isNotFound = error?.code === TASK_NOT_FOUND;
  return { task: isNotFound ? undefined : data, isNotFound, loadFailed: error !== null && !isNotFound && !data };
}

export function useCreateTask(): {
  createTask(input: Omit<CreateTaskPayload, "id">): CreateTaskPayload; // the task as sent, with its final client id
  isSending: boolean;
} {
  const queryClient = useQueryClient();

  const mutation = useMutation<Task, ApiError, CreateTaskPayload>({
    mutationKey: taskKeys.create,
    gcTime: Infinity,
    // Same scope as context create, so a task is sent only after the context it
    // references has been (§ 5).
    scope: createScope,
    // No retry (the default): POST /api/tasks isn't idempotent until § 97, so a
    // retry could create the task twice. Any failure goes to the failure dialog.
    // The context id is resolved when the request is sent, not when the task is
    // created: a context create ahead of it in the scope may have been merged into
    // an existing context by then (§ 6).
    mutationFn: (task) =>
      postTask(task.contextId ? { ...task, contextId: resolveContextId(queryClient, task.contextId) } : task),
  });

  const { mutate } = mutation;

  const createTask = useCallback(
    (input: Omit<CreateTaskPayload, "id">): CreateTaskPayload => {
      const task = { ...input, id: crypto.randomUUID() };
      mutate(task);
      return task;
    },
    [mutate],
  );

  return { createTask, isSending: mutation.isPending && !mutation.isPaused };
}

// Tasks created since `since` (ms), as sent, oldest first. A create that failed
// is left out: the server doesn't have it, so nothing may reference it.
export function useTasksCreatedSince(since: number): CreateTaskPayload[] {
  return useMutationState<CreateTaskPayload>({
    filters: {
      mutationKey: taskKeys.create,
      predicate: (mutation) => mutation.state.status !== "error" && mutation.state.submittedAt >= since,
    },
    select: (mutation) => mutation.state.variables as CreateTaskPayload,
  });
}
