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

let tasksRequestCount: number;
let deleteRequests: { path: string; body: unknown }[];

beforeEach(() => {
  tasksRequestCount = 0;
  deleteRequests = [];
  vi.stubGlobal("fetch", async (path: string, init?: RequestInit) => {
    if (init?.method === "DELETE") {
      deleteRequests.push({ path, body: init.body ? JSON.parse(init.body as string) : undefined });
      return new Response(null, { status: 204 });
    }
    if (path === "/api/tasks") tasksRequestCount++;
    const body = path === "/api/contexts" ? [{ id: "c-home", name: "Home", creationOrder: 0 }] : [project, subtask];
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
    expect(screen.getByText(/^1 Mar/)).toBeTruthy();
  });

  it("keeps showing what kept subtasks inherited after their project is deleted, without reloading the tasks", async () => {
    render(<DataStoreContainer><TasksPage /></DataStoreContainer>);
    await screen.findByText(project.title);

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    await userEvent.click(screen.getByRole("button", { name: "Keep subtasks" }));

    expect(await screen.findByText("Measure the walls")).toBeTruthy();
    expect(screen.queryByText(project.title)).toBeNull();
    expect(screen.getByText("Home")).toBeTruthy();
    expect(screen.getByText(/^1 Mar/)).toBeTruthy();
    expect(deleteRequests).toEqual([{ path: `/api/tasks/${project.id}`, body: { childAction: "reparent" } }]);
    expect(tasksRequestCount).toBe(1);
  });

  it("doesn't ask about subtasks once the last one is deleted", async () => {
    render(<DataStoreContainer><TasksPage /></DataStoreContainer>);
    await userEvent.click(await screen.findByText(project.title));
    await userEvent.click(screen.getAllByRole("button", { name: "Delete" })[1]!);
    expect(screen.queryByText(subtask.title)).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(screen.queryByText("This task has subtasks")).toBeNull();
    expect(screen.queryByText(project.title)).toBeNull();
    expect(deleteRequests.map((request) => request.path)).toEqual([`/api/tasks/${subtask.id}`, `/api/tasks/${project.id}`]);
  });
});
