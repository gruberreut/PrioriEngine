import { useCallback } from "react";
import { useMutation, useMutationState, useQueryClient } from "@tanstack/react-query";
import { createTask as postTask, type CreateTaskPayload } from "../services/taskCreationService";
import type { Task } from "../types/task";
import type { ApiError } from "../services/apiFetch";
import { resolveContextId } from "./contexts";
import { createScope } from "./core/scopes";

// Tasks in the client data store (documentation/techDesign/client-data-store/lld.md § 9).
// Create only for now: the tasks cache and the other mutations come with
// tasks/TASKS-TECH.md § 30, so pages that list tasks still fetch on their own.
//
// Invalidation table
//   create: no tasks cache yet, so it changes nothing in the store.
//
// Task creates are kept in the mutation cache for the whole session (gcTime:
// Infinity), so useTasksCreatedSince can list them. Fine while the user is the
// only one changing their tasks; revisit with collaboration. Nothing else reads
// the mutation cache, so this doesn't affect ranking or any query.

export type { CreateTaskPayload };

export const taskKeys = {
  create: ["tasks", "create"] as const, // the mutation key
};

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
    // No retry (the default): POST /api/tasks isn't idempotent until § 30, so a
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
