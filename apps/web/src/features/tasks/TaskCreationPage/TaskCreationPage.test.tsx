// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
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
  priority: 3,
  priorityUpdatedAt: "2026-12-01T00:00:00.000Z",
  dueDate: "2027-03-01T00:00:00.000Z",
  lastSuggestedAt: null,
  contextId: "c-home",
  inheritedContextId: null,
  inheritedDueDate: null,
  parentId: null,
};
const subproject: Task = {
  ...project,
  id: "t-subproject",
  title: "Order cabinets",
  parentId: project.id,
  dueDate: null,
  inheritedDueDate: project.dueDate,
  contextId: null,
  inheritedContextId: project.contextId,
};
const contexts = [
  { id: "c-home", name: "Home", creationOrder: 0 },
  { id: "c-work", name: "Work", creationOrder: 1 },
];

let postedTasks: Record<string, unknown>[];
let parentResponse: () => Promise<Response>;
let contextsResponse: () => Promise<Response>;

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

beforeEach(() => {
  postedTasks = [];
  contextsResponse = async () => jsonResponse(200, contexts);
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
    if (path === "/api/contexts") return contextsResponse();
    if (path === "/api/tasks") return jsonResponse(200, [project, subproject]);
    return parentResponse();
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function renderPagesAt(path: string) {
  render(
    <DataStoreContainer>
      <MemoryRouter initialEntries={[path]}>
        <Link to="/elsewhere">Leave</Link>
        <Link to={`/tasks/new?parentId=${project.id}`}>Return</Link>
        <Routes>
          <Route path="/tasks/new" element={<TaskCreationPage />} />
          <Route path="/tasks/:id" element={<TaskDetailPage />} />
          <Route path="/elsewhere" element={null} />
        </Routes>
      </MemoryRouter>
    </DataStoreContainer>,
  );
}

const saveButton = () => screen.getByRole("button", { name: "Save task" });

async function chooseContext(name: string) {
  await userEvent.click(screen.getByRole("button", { name: "Context" }));
  await userEvent.click(screen.getByRole("option", { name }));
}

async function openAddSubtaskFrom(parent: Task) {
  parentResponse = async () => jsonResponse(200, parent);
  renderPagesAt(`/tasks/${parent.id}`);
  await userEvent.click(await screen.findByRole("button", { name: /Add subtask/ }));
  await screen.findByText(parent.title);
}

/** `context` is picked for a task with none to inherit. */
async function addUrgentTask(title: string, { context }: { context?: string } = {}) {
  await userEvent.type(screen.getByRole("textbox", { name: "Title" }), title);
  if (context) await chooseContext(context);
  await userEvent.click(screen.getByRole("radio", { name: "Urgent" }));
  const shownDueDate = (screen.getByLabelText("Due date") as HTMLInputElement).value;
  await userEvent.click(saveButton());
  await waitFor(() => expect(postedTasks.at(-1)).toMatchObject({ title }));
  return { shownDueDate, posted: postedTasks.at(-1)! };
}

describe("TaskCreationPage: the due date proposed for an urgent task", () => {
  // Just after midnight and just before it: one of them is on another UTC day
  // in any time zone that isn't UTC.
  it.each([
    ["just after midnight", new Date(2027, 0, 14, 0, 30)],
    ["just before midnight", new Date(2027, 0, 14, 23, 30)],
  ])("is tomorrow in local time (%s)", async (_, now) => {
    vi.useFakeTimers({ toFake: ["Date"], now });
    renderPagesAt("/tasks/new");

    const { shownDueDate, posted } = await addUrgentTask("File the tax return", { context: "Home" });

    expect(shownDueDate).toBe("2027-01-15");
    expect(posted).toMatchObject({ priority: 1, dueDate: "2027-01-15" });
  });

  it("is still tomorrow when the page was opened before midnight", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2027, 0, 14, 23, 30) });
    renderPagesAt("/tasks/new");
    await screen.findByRole("textbox", { name: "Title" });

    vi.setSystemTime(new Date(2027, 0, 15, 0, 30));
    const { shownDueDate } = await addUrgentTask("File the tax return", { context: "Home" });

    expect(shownDueDate).toBe("2027-01-16");
  });
});

describe("TaskCreationPage: adding a subtask", () => {
  it.each([
    ["its parent", project],
    ["a higher ancestor", subproject],
  ])("inherits the due date of %s", async (_, parent) => {
    await openAddSubtaskFrom(parent);

    const { shownDueDate, posted } = await addUrgentTask("Measure the walls");

    expect(shownDueDate).toBe("2027-03-01");
    expect(posted).toMatchObject({ parentId: parent.id, priority: 1, dueDate: null });
  });

  it("inherits a due date through a parent created in this session", async () => {
    await openAddSubtaskFrom(project);
    await addUrgentTask("Measure the walls");
    await userEvent.click(await screen.findByRole("button", { name: /Measure the walls/ }));

    const { shownDueDate, posted } = await addUrgentTask("Buy a tape measure");

    expect(shownDueDate).toBe("2027-03-01");
    expect(posted).toMatchObject({ parentId: postedTasks[0]!.id, dueDate: null });
  });

  it("inherits a context, also through a parent created in this session", async () => {
    await openAddSubtaskFrom(subproject);
    await waitFor(() => expect(screen.getByRole("button", { name: "Context" }).textContent).toBe("Home"));

    const { posted } = await addUrgentTask("Measure the walls");
    expect(posted).toMatchObject({ contextId: null });

    const createdTask = await screen.findByRole("button", { name: /Measure the walls/ });
    expect(createdTask.textContent).toContain("Home");
    await userEvent.click(createdTask);
    expect(screen.getByRole("button", { name: "Context" }).textContent).toBe("Home");
  });

  it("checks the parent again each time the page opens", async () => {
    await openAddSubtaskFrom(project);
    parentResponse = async () => jsonResponse(404, { error: "Task not found", code: "task_not_found" });

    await userEvent.click(screen.getByRole("link", { name: "Leave" }));
    await userEvent.click(screen.getByRole("link", { name: "Return" }));

    expect(await screen.findByText(/no longer exists/)).toBeTruthy();
    expect(screen.queryByText(project.title)).toBeNull();
  });

  it("treats an empty parent id as no parent", async () => {
    renderPagesAt("/tasks/new?parentId=");

    // Save waits only for the contexts, not for a parent.
    await waitFor(() => expect(saveButton()).toHaveProperty("disabled", false));
  });

  it("can't be saved until the parent loads, and keeps what the user chose meanwhile", async () => {
    let resolveParent!: (response: Response) => void;
    parentResponse = () => new Promise((resolve) => { resolveParent = resolve; });
    renderPagesAt(`/tasks/new?parentId=${project.id}`);

    await userEvent.click(screen.getByRole("button", { name: "Context" }));
    await userEvent.click(await screen.findByRole("option", { name: "Work" }));
    expect(saveButton()).toHaveProperty("disabled", true);

    resolveParent(jsonResponse(200, project));
    await screen.findByText(project.title);

    expect(screen.getByRole("button", { name: "Context" }).textContent).toBe("Work");
    expect(saveButton()).toHaveProperty("disabled", false);
  });

  it("can't be saved until the contexts load, then saves an inherited context", async () => {
    let resolveContexts!: (response: Response) => void;
    contextsResponse = () => new Promise((resolve) => { resolveContexts = resolve; });
    parentResponse = async () => jsonResponse(200, subproject);
    renderPagesAt(`/tasks/new?parentId=${subproject.id}`);
    await screen.findByText(subproject.title);
    await userEvent.type(screen.getByRole("textbox", { name: "Title" }), "Measure the walls");
    expect(saveButton()).toHaveProperty("disabled", true);

    resolveContexts(jsonResponse(200, contexts));
    await waitFor(() => expect(saveButton()).toHaveProperty("disabled", false));
    await userEvent.click(saveButton());

    await waitFor(() => expect(postedTasks).toHaveLength(1));
    expect(postedTasks[0]).toMatchObject({ parentId: subproject.id, contextId: null });
  });

  it("can still save a subtask when the parent fails to load, and says what isn't shown", async () => {
    parentResponse = async () => jsonResponse(500, { error: "Database error" });
    renderPagesAt(`/tasks/new?parentId=${project.id}`);

    // The request is retried once, after a second.
    expect(await screen.findByText(/couldn't be loaded/, undefined, { timeout: 3000 })).toBeTruthy();
    await userEvent.click(await screen.findByRole("button", { name: "OK" }));
    expect((await screen.findByText(/couldn't be loaded/, undefined, { timeout: 3000 })).textContent).toContain(
      "Pick a context to save this one as its subtask.",
    );
    await userEvent.type(screen.getByRole("textbox", { name: "Title" }), "Measure the walls");
    // The parent's context isn't known, so the subtask needs its own.
    await chooseContext("Home");
    await userEvent.click(saveButton());

    await waitFor(() => expect(postedTasks).toHaveLength(1));
    expect(postedTasks[0]).toMatchObject({ title: "Measure the walls", parentId: project.id, contextId: "c-home" });

    // An urgent one needs a date the user picks: a proposed one would replace the parent's.
    const createdTask = await screen.findByRole("button", { name: /Measure the walls/ });
    await userEvent.click(createdTask);
    await userEvent.type(screen.getByRole("textbox", { name: "Title" }), "Buy a tape measure");
    await userEvent.click(screen.getByRole("radio", { name: "Urgent" }));
    expect((screen.getByLabelText("Due date") as HTMLInputElement).value).toBe("");
    await userEvent.click(saveButton());
    expect(screen.getByText("Due date is required")).toBeTruthy();
    expect(postedTasks).toHaveLength(1);

    await userEvent.type(screen.getByLabelText("Due date"), "2027-02-01");
    await userEvent.click(saveButton());
    await waitFor(() => expect(postedTasks).toHaveLength(2));
    expect(postedTasks[1]).toMatchObject({ parentId: postedTasks[0]!.id, dueDate: "2027-02-01" });
  });

  it("says when the parent no longer exists, and saves the task on its own", async () => {
    parentResponse = async () => jsonResponse(404, { error: "Task not found", code: "task_not_found" });
    renderPagesAt("/tasks/new?parentId=t-deleted");

    expect(await screen.findByText(/no longer exists/)).toBeTruthy();
    const { posted } = await addUrgentTask("Measure the walls", { context: "Home" });

    expect(posted).toMatchObject({ parentId: null });
  });
});
