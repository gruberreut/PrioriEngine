// @vitest-environment jsdom
import type { ReactNode } from "react";
import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { onlineManager, QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { createQueryClient } from "./core/queryClient";
import { contextKeys, resolveContextId, useContexts, useCreateContext, useResolveContextId } from "./contexts";
import type { ContextItem } from "../types/context";

const garden: ContextItem = { id: "c-garden", name: "Garden", creationOrder: 0 };
const work: ContextItem = { id: "c-work", name: "Work", creationOrder: 1 };

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

// A deferred response, so a test can look at the cache while a request is in flight.
function deferred() {
  let resolve!: (res: Response) => void;
  let reject!: (err: unknown) => void;
  const promise = new Promise<Response>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

let fetchMock: ReturnType<typeof vi.fn>;
let onTechnicalError: Mock<() => void>;
let client: QueryClient;

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

function postedBodies(): unknown[] {
  return fetchMock.mock.calls
    .filter(([, init]) => (init as RequestInit | undefined)?.method === "POST")
    .map(([, init]) => JSON.parse((init as RequestInit).body as string));
}

// Renders the read and create hooks together, with the list loaded.
async function renderLoaded() {
  const hook = renderHook(
    () => ({ list: useContexts(), create: useCreateContext(), resolve: useResolveContextId() }),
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
    init?.method === "POST" ? new Promise<Response>(() => {}) : json(200, [work, garden]),
  );
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  client.clear();
  onlineManager.setOnline(true);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("useContexts", () => {
  it("is not loaded until the list arrives, then returns it sorted by creationOrder", async () => {
    const { result } = renderHook(() => useContexts(), { wrapper });

    expect(result.current).toEqual({ contexts: [], isLoaded: false });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(result.current.contexts).toEqual([garden, work]);
  });

  it("loads once: a second reader uses the cached list", async () => {
    await renderLoaded();
    renderHook(() => useContexts(), { wrapper });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("useCreateContext", () => {
  it("adds the context to the end of the list at once, with a client id and no creationOrder yet", async () => {
    const { result } = await renderLoaded();

    let outcome!: ReturnType<typeof result.current.create.createContext>;
    act(() => {
      outcome = result.current.create.createContext("  Errands ");
    });

    expect(outcome.status).toBe("created");
    const created = outcome.status === "created" ? outcome.context : undefined;
    expect(created).toMatchObject({ name: "Errands", creationOrder: null });
    await waitFor(() => expect(result.current.list.contexts).toEqual([garden, work, created]));
    expect(postedBodies()).toEqual([{ id: created?.id, name: "Errands" }]);
  });

  it("keeps the server's creationOrder once the create succeeds", async () => {
    const post = deferred();
    fetchMock.mockImplementation(async (_path: string, init?: RequestInit) =>
      init?.method === "POST" ? post.promise : json(200, [garden, work]),
    );
    const { result } = await renderLoaded();

    let id = "";
    act(() => {
      const outcome = result.current.create.createContext("Errands");
      if (outcome.status === "created") id = outcome.context.id;
    });
    await waitFor(() => expect(result.current.create.isSending).toBe(true));
    post.resolve(json(201, { id, name: "Errands", creationOrder: 5, userId: "u1" }));

    await waitFor(() => expect(result.current.create.isSending).toBe(false));
    expect(result.current.list.contexts).toEqual([garden, work, { id, name: "Errands", creationOrder: 5 }]);
  });

  it("puts the row back if a refetch removed it while the create was pending", async () => {
    const post = deferred();
    fetchMock.mockImplementation(async (_path: string, init?: RequestInit) =>
      init?.method === "POST" ? post.promise : json(200, [garden, work]),
    );
    const { result } = await renderLoaded();

    let id = "";
    act(() => {
      const outcome = result.current.create.createContext("Errands");
      if (outcome.status === "created") id = outcome.context.id;
    });
    await waitFor(() => expect(result.current.list.contexts).toHaveLength(3));
    act(() => client.setQueryData(contextKeys.all, [garden, work]));
    post.resolve(json(201, { id, name: "Errands", creationOrder: 2 }));

    await waitFor(() => expect(result.current.list.contexts).toHaveLength(3));
    expect(result.current.list.contexts[2]).toEqual({ id, name: "Errands", creationOrder: 2 });
  });

  it("returns the existing context for a name already in the list, and sends nothing", async () => {
    const { result } = await renderLoaded();

    let outcome!: ReturnType<typeof result.current.create.createContext>;
    act(() => {
      outcome = result.current.create.createContext(" Garden ");
    });

    expect(outcome).toEqual({ status: "duplicate", existing: garden });
    expect(postedBodies()).toEqual([]);
    expect(result.current.list.contexts).toEqual([garden, work]);
  });

  it("doesn't create or send anything before the list has loaded", () => {
    const { result } = renderHook(() => useCreateContext(), { wrapper });

    expect(result.current.createContext("Errands")).toEqual({ status: "not_created", reason: "list_not_loaded" });
    expect(postedBodies()).toEqual([]);
  });

  it("doesn't create or send anything after the list failed to load", async () => {
    fetchMock.mockImplementation(async () => json(500, { error: "Database error" }));
    const { result } = renderHook(() => ({ list: useContexts(), create: useCreateContext() }), { wrapper });

    await waitFor(() => expect(onTechnicalError).toHaveBeenCalled(), { timeout: 3000 });
    expect(result.current.list.isLoaded).toBe(false);
    expect(result.current.create.createContext("Errands")).toEqual({ status: "not_created", reason: "list_not_loaded" });
    expect(postedBodies()).toEqual([]);
  });

  it("after a name_taken with no existing context in the body, drops the row and refetches", async () => {
    let lists = 0;
    fetchMock.mockImplementation(async (_path: string, init?: RequestInit) => {
      if (init?.method === "POST") return json(409, { error: "Context name already taken", code: "name_taken" });
      lists++;
      return json(200, [garden, work]);
    });
    const { result } = await renderLoaded();

    act(() => {
      result.current.create.createContext("Errands");
    });

    await waitFor(() => expect(lists).toBe(2));
    expect(result.current.list.contexts).toEqual([garden, work]);
    expect(result.current.create.nameTakenOnServer).toBeNull();
    expect(onTechnicalError).not.toHaveBeenCalled();
  });

  describe("when the server says the name is taken", () => {
    const existing: ContextItem = { id: "c-errands", name: "Errands", creationOrder: 3 };

    beforeEach(() => {
      fetchMock.mockImplementation(async (_path: string, init?: RequestInit) =>
        init?.method === "POST"
          ? json(409, { error: "Context name already taken", code: "name_taken", context: { ...existing, userId: "u1" } })
          : json(200, [garden, work]),
      );
    });

    async function createTaken() {
      const hook = await renderLoaded();
      let id = "";
      act(() => {
        const outcome = hook.result.current.create.createContext("Errands");
        if (outcome.status === "created") id = outcome.context.id;
      });
      await waitFor(() => expect(hook.result.current.create.nameTakenOnServer).not.toBeNull());
      return { ...hook, id };
    }

    it("replaces the optimistic row with the existing context", async () => {
      const { result } = await createTaken();

      expect(result.current.list.contexts).toEqual([garden, work, existing]);
    });

    it("resolves the optimistic id to the existing one", async () => {
      const { result, id } = await createTaken();

      expect(result.current.resolve(id)).toBe(existing.id);
      expect(resolveContextId(client, id)).toBe(existing.id);
      expect(result.current.resolve(garden.id)).toBe(garden.id);
    });

    it("reports the taken name until reset, and opens no failure dialog", async () => {
      const { result } = await createTaken();

      expect(result.current.create.nameTakenOnServer).toBe("Errands");
      expect(onTechnicalError).not.toHaveBeenCalled();

      act(() => result.current.create.reset());
      await waitFor(() => expect(result.current.create.nameTakenOnServer).toBeNull());
    });

    it("doesn't add the existing context twice if a refetch already brought it in", async () => {
      const { result } = await renderLoaded();
      let id = "";
      act(() => {
        const outcome = result.current.create.createContext("Errands");
        if (outcome.status === "created") id = outcome.context.id;
        // A refetch lands while the create is in flight, with the existing context in it.
        client.setQueryData(contextKeys.all, [garden, work, existing]);
      });
      await waitFor(() => expect(result.current.create.nameTakenOnServer).not.toBeNull());

      expect(result.current.list.contexts).toEqual([garden, work, existing]);
      expect(result.current.resolve(id)).toBe(existing.id);
    });

    it("keeps merges per client: a fresh client starts with none", async () => {
      const { id } = await createTaken();

      const fresh = createQueryClient({ onTechnicalError });
      expect(resolveContextId(fresh, id)).toBe(id);
    });
  });

  it("sends a technical failure to the central handler and leaves the row for its refresh", async () => {
    fetchMock.mockImplementation(async (_path: string, init?: RequestInit) =>
      init?.method === "POST" ? json(500, { error: "Database error" }) : json(200, [garden, work]),
    );
    const { result } = await renderLoaded();

    act(() => {
      result.current.create.createContext("Errands");
    });

    await waitFor(() => expect(onTechnicalError).toHaveBeenCalledTimes(1));
    expect(result.current.create.nameTakenOnServer).toBeNull();
    expect(result.current.list.contexts.map((c) => c.name)).toEqual(["Garden", "Work", "Errands"]);
  });

  it("retries once on a network error, with the same id", async () => {
    let posts = 0;
    fetchMock.mockImplementation(async (_path: string, init?: RequestInit) => {
      if (init?.method !== "POST") return json(200, [garden, work]);
      posts++;
      if (posts === 1) throw new TypeError("Failed to fetch");
      const { id, name } = JSON.parse(init.body as string);
      return json(201, { id, name, creationOrder: 2 });
    });
    const { result } = await renderLoaded();

    act(() => {
      result.current.create.createContext("Errands");
    });

    await waitFor(() => expect(posts).toBe(2), { timeout: 3000 });
    await waitFor(() => expect(result.current.create.isSending).toBe(false));
    const [first, second] = postedBodies() as { id: string }[];
    expect(second.id).toBe(first.id);
    expect(onTechnicalError).not.toHaveBeenCalled();
  });

  it("doesn't retry an HTTP error", async () => {
    fetchMock.mockImplementation(async (_path: string, init?: RequestInit) =>
      init?.method === "POST" ? json(500, { error: "Database error" }) : json(200, [garden, work]),
    );
    const { result } = await renderLoaded();

    act(() => {
      result.current.create.createContext("Errands");
    });

    await waitFor(() => expect(onTechnicalError).toHaveBeenCalled());
    expect(postedBodies()).toHaveLength(1);
  });

  it("is sending while the request is in flight, but not while paused offline", async () => {
    const { result } = await renderLoaded();

    onlineManager.setOnline(false);
    act(() => {
      result.current.create.createContext("Errands");
    });

    await waitFor(() => expect(result.current.list.contexts).toHaveLength(3));
    expect(result.current.create.isSending).toBe(false);
    expect(postedBodies()).toEqual([]);

    act(() => onlineManager.setOnline(true));
    await waitFor(() => expect(result.current.create.isSending).toBe(true));
    expect(postedBodies()).toHaveLength(1);
  });

  it("sends creates in the shared scope one after another", async () => {
    const posts: ReturnType<typeof deferred>[] = [];
    fetchMock.mockImplementation(async (_path: string, init?: RequestInit) => {
      if (init?.method !== "POST") return json(200, [garden, work]);
      const post = deferred();
      posts.push(post);
      return post.promise;
    });
    const { result } = await renderLoaded();
    // A second hook instance, as a second page would have
    const other = renderHook(() => useCreateContext(), { wrapper });

    let firstId = "";
    act(() => {
      const first = result.current.create.createContext("Errands");
      if (first.status === "created") firstId = first.context.id;
      other.result.current.createContext("Reading");
    });

    await waitFor(() => expect(posts).toHaveLength(1));
    // Both rows are in the list, but only the first request has been sent.
    await waitFor(() => expect(result.current.list.contexts).toHaveLength(4));
    expect(postedBodies()).toHaveLength(1);

    posts[0].resolve(json(201, { id: firstId, name: "Errands", creationOrder: 2 }));
    await waitFor(() => expect(posts).toHaveLength(2));
    expect((postedBodies()[1] as { name: string }).name).toBe("Reading");
  });
});
