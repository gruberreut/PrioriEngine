// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DataStoreContainer } from "../../../data/core/DataStoreContainer";
import type { Task } from "../../../types/task";
import { TasksPage } from "./TasksPage";

const project: Task = {
  id: "t-project",
  title: "Renovate the kitchen",
  duration: 60,
  energyRequired: "medium",
  location: "home",
  status: "pending",
  priority: 3,
  priorityUpdatedAt: "2026-12-01T00:00:00.000Z",
  dueDate: "2027-03-01T00:00:00.000Z",
  inheritedDueDate: null,
  contextId: "c-home",
  inheritedContextId: null,
  lastSuggestedAt: null,
  parentId: null,
  hasChildren: true,
};
const subtask: Task = {
  ...project,
  id: "t-subtask",
  title: "Measure the walls",
  parentId: project.id,
  dueDate: null,
  inheritedDueDate: project.dueDate,
  contextId: null,
  inheritedContextId: project.contextId,
  hasChildren: false,
};

let serverTasks: Task[];

beforeEach(() => {
  serverTasks = [project, subtask];
  vi.stubGlobal("fetch", async (path: string, init?: RequestInit) => {
    if (init?.method === "DELETE") {
      // Keeping subtasks stores the inherited due date on them; the inherited context is lost (§ 55).
      serverTasks = [{ ...subtask, parentId: null, dueDate: project.dueDate, inheritedDueDate: null, inheritedContextId: null }];
      return new Response(null, { status: 204 });
    }
    const body = path === "/api/contexts" ? [{ id: "c-home", name: "Home", creationOrder: 0 }] : serverTasks;
    return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("TasksPage", () => {
  it("shows a subtask's inherited context and due date", async () => {
    render(<DataStoreContainer><TasksPage /></DataStoreContainer>);

    await userEvent.click(await screen.findByText(project.title));

    expect(await screen.findByText("Home")).toBeTruthy();
    expect(screen.getByText("Due 1 Mar 2027")).toBeTruthy();
  });

  it("shows what the server stored on kept subtasks after their project is deleted", async () => {
    render(<DataStoreContainer><TasksPage /></DataStoreContainer>);
    await screen.findByText(project.title);

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    await userEvent.click(screen.getByRole("button", { name: "Keep subtasks" }));

    expect(await screen.findByText("Measure the walls")).toBeTruthy();
    await vi.waitFor(() => expect(screen.queryByText("Home")).toBeNull());
    expect(screen.getByText("Due 1 Mar 2027")).toBeTruthy();
  });

  describe("the refresh after keeping subtasks", () => {
    const leaf: Task = { ...project, id: "t-leaf", title: "Water the plants", hasChildren: false };

    async function deleteProjectKeepingSubtasks() {
      await userEvent.click((await screen.findAllByRole("button", { name: "Delete" }))[0]!);
      await userEvent.click(screen.getByRole("button", { name: "Keep subtasks" }));
    }

    it("doesn't bring back a task whose own delete is still being sent", async () => {
      let tasksRequests = 0;
      vi.stubGlobal("fetch", async (path: string, init?: RequestInit) => {
        if (init?.method === "DELETE") {
          return path.endsWith(leaf.id) ? new Promise<Response>(() => {}) : new Response(null, { status: 204 });
        }
        if (path === "/api/tasks") tasksRequests++;
        const tasks = tasksRequests > 1 ? [{ ...subtask, parentId: null }, leaf] : [project, subtask, leaf];
        return new Response(JSON.stringify(path === "/api/tasks" ? tasks : []), { status: 200 });
      });
      render(<DataStoreContainer><TasksPage /></DataStoreContainer>);
      await screen.findByText(leaf.title);

      await userEvent.click(screen.getAllByRole("button", { name: "Delete" })[1]!);
      await deleteProjectKeepingSubtasks();

      await vi.waitFor(() => expect(tasksRequests).toBe(2));
      await screen.findByText(subtask.title);
      expect(screen.queryByText(leaf.title)).toBeNull();
    });

    it("keeps the list on screen when it fails", async () => {
      let tasksRequests = 0;
      vi.stubGlobal("fetch", async (path: string, init?: RequestInit) => {
        if (init?.method === "DELETE") return new Response(null, { status: 204 });
        if (path === "/api/tasks" && ++tasksRequests > 1) throw new TypeError("Failed to fetch");
        return new Response(JSON.stringify(path === "/api/tasks" ? [project, subtask] : []), { status: 200 });
      });
      render(<DataStoreContainer><TasksPage /></DataStoreContainer>);
      await screen.findByText(project.title);

      await deleteProjectKeepingSubtasks();

      await vi.waitFor(() => expect(tasksRequests).toBe(2));
      expect(await screen.findByText(subtask.title)).toBeTruthy();
      expect(screen.queryByText(/Could not load tasks/)).toBeNull();
    });
  });
});
