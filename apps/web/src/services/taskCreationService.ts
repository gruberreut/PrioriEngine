import type { CreateTaskPayload, Task } from "../types/task";
import { apiFetch } from "./apiFetch";

export function createTask(payload: CreateTaskPayload, signal?: AbortSignal): Promise<Task> {
  return apiFetch<Task>("/api/tasks", { method: "POST", body: payload, signal });
}
