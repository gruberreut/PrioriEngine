// @vitest-environment jsdom
import type { ReactNode } from "react";
import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { onlineManager, QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { createQueryClient } from "./core/queryClient";
import { useContexts, useCreateContext } from "./contexts";
import { useCreateTask, useTasksCreatedSince } from "./tasks";
import type { ContextItem } from "../types/context";
import type { CreateTaskPayload } from "../types/task";

const garden: ContextItem = { id: "c-garden", name: "Garden", creationOrder: 0 };

const input: Omit<CreateTaskPayload, "id"> = {
  parentId: null,
  contextId: garden.id,
  title: "Water the plants",
  priority: 3,
  dueDate: null,
  duration: 10,
  energyRequired: "low",
  location: "home",
};

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function deferred() {
  let resolve!: (res: Response) => void;
  const promise = new Promise<Response>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

let fetchMock: ReturnType<typeof vi.fn>;
let onTechnicalError: Mock<() => void>;
let client: QueryClient;

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

function posted(path: string): Record<string, unknown>[] {
  return fetchMock.mock.calls
    .filter(([p, init]) => p === path && (init as RequestInit | undefined)?.method === "POST")
    .map(([, init]) => JSON.parse((init as RequestInit).body as string));
}

// The task and context create hooks together, with the context list loaded.
async function renderLoaded() {
  const hook = renderHook(
    () => ({ list: useContexts(), contexts: useCreateContext(), tasks: useCreateTask() }),
    { wrapper },
  );
  await waitFor(() => expect(hook.result.current.list.isLoaded).toBe(true));
  return hook;
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  onTechnicalError = vi.fn<() => void>();
  client = createQueryClient({ onTechnicalError });
  fetchMock = vi.fn(async (_path: string, init?: RequestInit) =>
    init?.method === "POST" ? new Promise<Response>(() => {}) : json(200, [garden]),
  );
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  client.clear();
  onlineManager.setOnline(true);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("useCreateTask", () => {
  it("returns the task at once with a client id, and sends it as returned", async () => {
    const { result } = await renderLoaded();

    let task!: CreateTaskPayload;
    act(() => {
      task = result.current.tasks.createTask(input);
    });

    expect(task).toEqual({ ...input, id: expect.any(String) });
    await waitFor(() => expect(posted("/api/tasks")).toEqual([task]));
  });

  it("waits for a context create ahead of it in the shared scope", async () => {
    const contextPost = deferred();
    fetchMock.mockImplementation(async (path: string, init?: RequestInit) => {
      if (init?.method !== "POST") return json(200, [garden]);
      if (path === "/api/contexts") return contextPost.promise;
      return new Promise<Response>(() => {});
    });
    const { result } = await renderLoaded();

    let contextId = "";
    act(() => {
      const outcome = result.current.contexts.createContext("Errands");
      if (outcome.status === "created") contextId = outcome.context.id;
      result.current.tasks.createTask({ ...input, contextId });
    });

    await waitFor(() => expect(posted("/api/contexts")).toHaveLength(1));
    expect(posted("/api/tasks")).toEqual([]);

    contextPost.resolve(json(201, { id: contextId, name: "Errands", creationOrder: 1 }));
    await waitFor(() => expect(posted("/api/tasks")).toHaveLength(1));
    expect(posted("/api/tasks")[0].contextId).toBe(contextId);
  });

  it("is sent to the existing context when its context was merged after name_taken", async () => {
    const existing: ContextItem = { id: "c-errands", name: "Errands", creationOrder: 1 };
    fetchMock.mockImplementation(async (path: string, init?: RequestInit) => {
      if (init?.method !== "POST") return json(200, [garden]);
      if (path === "/api/contexts") {
        return json(409, { error: "Context name already taken", code: "name_taken", context: existing });
      }
      return new Promise<Response>(() => {});
    });
    const { result } = await renderLoaded();

    let task!: CreateTaskPayload;
    act(() => {
      const outcome = result.current.contexts.createContext("Errands");
      const optimisticId = outcome.status === "created" ? outcome.context.id : "";
      task = result.current.tasks.createTask({ ...input, contextId: optimisticId });
    });

    await waitFor(() => expect(posted("/api/tasks")).toHaveLength(1));
    expect(posted("/api/tasks")[0]).toEqual({ ...task, contextId: existing.id });
  });

  it("sends a task with no context as is", async () => {
    const { result } = await renderLoaded();

    act(() => {
      result.current.tasks.createTask({ ...input, contextId: null });
    });

    await waitFor(() => expect(posted("/api/tasks")).toHaveLength(1));
    expect(posted("/api/tasks")[0].contextId).toBeNull();
  });

  it("doesn't retry a network error, and sends the failure to the central handler", async () => {
    fetchMock.mockImplementation(async (_path: string, init?: RequestInit) => {
      if (init?.method === "POST") throw new TypeError("Failed to fetch");
      return json(200, [garden]);
    });
    const { result } = await renderLoaded();

    act(() => {
      result.current.tasks.createTask(input);
    });

    await waitFor(() => expect(onTechnicalError).toHaveBeenCalledTimes(1));
    expect(posted("/api/tasks")).toHaveLength(1);
  });

  it("is sending while the request is in flight, but not while paused offline", async () => {
    const { result } = await renderLoaded();

    onlineManager.setOnline(false);
    act(() => {
      result.current.tasks.createTask(input);
    });

    expect(result.current.tasks.isSending).toBe(false);
    expect(posted("/api/tasks")).toEqual([]);

    act(() => onlineManager.setOnline(true));
    await waitFor(() => expect(result.current.tasks.isSending).toBe(true));
    expect(posted("/api/tasks")).toHaveLength(1);
  });
});

describe("useTasksCreatedSince", () => {
  async function renderWithList(since: number) {
    const hook = renderHook(
      () => ({ list: useContexts(), tasks: useCreateTask(), created: useTasksCreatedSince(since) }),
      { wrapper },
    );
    await waitFor(() => expect(hook.result.current.list.isLoaded).toBe(true));
    return hook;
  }

  it("lists the tasks created since the given time, as sent, oldest first", async () => {
    const { result } = await renderWithList(0);

    let first!: CreateTaskPayload;
    let second!: CreateTaskPayload;
    act(() => {
      first = result.current.tasks.createTask(input);
      second = result.current.tasks.createTask({ ...input, title: "Mow the lawn" });
    });

    await waitFor(() => expect(result.current.created).toEqual([first, second]));
  });

  it("leaves out tasks created before the given time", async () => {
    const before = await renderWithList(0);
    act(() => {
      before.result.current.tasks.createTask(input);
    });
    await waitFor(() => expect(before.result.current.created).toHaveLength(1));

    const later = renderHook(() => useTasksCreatedSince(Date.now() + 1), { wrapper });

    expect(later.result.current).toEqual([]);
  });

  it("leaves out a task whose create failed", async () => {
    fetchMock.mockImplementation(async (_path: string, init?: RequestInit) =>
      init?.method === "POST" ? json(500, { error: "Database error" }) : json(200, [garden]),
    );
    const { result } = await renderWithList(0);

    act(() => {
      result.current.tasks.createTask(input);
    });

    await waitFor(() => expect(onTechnicalError).toHaveBeenCalled());
    expect(result.current.created).toEqual([]);
  });

  it("keeps finished creates for the whole session", async () => {
    const { result } = await renderWithList(0);

    act(() => {
      result.current.tasks.createTask(input);
    });

    expect(client.getMutationCache().getAll()[0].options.gcTime).toBe(Infinity);
  });
});
