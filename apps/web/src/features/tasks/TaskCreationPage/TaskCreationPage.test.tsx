// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { DataStoreContainer } from "../../../data/core/DataStoreContainer";
import type { Task } from "../../../types/task";
import { TaskDetailPage } from "../TaskDetailPage/TaskDetailPage";
import { TaskCreationPage } from "./TaskCreationPage";

const project: Task = {
  id: "t-project",
  title: "Renovate the kitchen",
  duration: 60,
  energyRequired: "medium",
  location: "home",
  status: "pending",
  contexts: [],
  priority: 3,
  priorityUpdatedAt: "2026-12-01T00:00:00.000Z",
  dueDate: "2027-03-01T00:00:00.000Z",
  lastSuggestedAt: null,
  parentId: null,
};
const subproject: Task = { ...project, id: "t-subproject", title: "Order cabinets", dueDate: null, parentId: project.id };

let postedTasks: Record<string, unknown>[];

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

beforeEach(() => {
  postedTasks = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("fetch", async (path: string, init?: RequestInit) => {
    if (init?.method === "POST") {
      const task = JSON.parse(init.body as string) as Record<string, unknown>;
      postedTasks.push(task);
      return jsonResponse(201, task);
    }
    return jsonResponse(200, path === "/api/tasks" ? [project, subproject] : []);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function openAddSubtaskFrom(taskId: string) {
  render(
    <DataStoreContainer>
      <MemoryRouter initialEntries={[`/tasks/${taskId}`]}>
        <Routes>
          <Route path="/tasks/new" element={<TaskCreationPage />} />
          <Route path="/tasks/:id" element={<TaskDetailPage />} />
        </Routes>
      </MemoryRouter>
    </DataStoreContainer>,
  );
  await userEvent.click(await screen.findByRole("button", { name: /Add subtask/ }));
}

async function addUrgentTask(title: string) {
  await userEvent.type(screen.getByRole("textbox", { name: "Title" }), title);
  await userEvent.click(screen.getByRole("radio", { name: "Urgent" }));
  const shownDueDate = (screen.getByLabelText("Due date") as HTMLInputElement).value;
  await userEvent.click(screen.getByRole("button", { name: "Save task" }));
  await waitFor(() => expect(postedTasks.at(-1)).toMatchObject({ title }));
  return { shownDueDate, posted: postedTasks.at(-1)! };
}

describe("TaskCreationPage: an urgent subtask's inherited due date", () => {
  it.each([
    ["its parent", project],
    ["a higher ancestor", subproject],
  ])("comes from %s", async (_, parent) => {
    await openAddSubtaskFrom(parent.id);

    const { shownDueDate, posted } = await addUrgentTask("Measure the walls");

    expect(shownDueDate).toBe("2027-03-01");
    expect(posted).toMatchObject({ parentId: parent.id, priority: 1, dueDate: null });
  });

  it("comes through a parent created in this session", async () => {
    await openAddSubtaskFrom(project.id);
    await addUrgentTask("Measure the walls");
    await userEvent.click(await screen.findByRole("button", { name: /Measure the walls/ }));

    const { shownDueDate, posted } = await addUrgentTask("Buy a tape measure");

    expect(shownDueDate).toBe("2027-03-01");
    expect(posted).toMatchObject({ parentId: postedTasks[0]!.id, dueDate: null });
  });
});
