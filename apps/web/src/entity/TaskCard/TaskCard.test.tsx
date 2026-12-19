// @vitest-environment jsdom
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { TaskCard } from "./TaskCard";
import type { Task } from "../../types/task";

const contexts = [
  { id: "c-garden", name: "Garden", creationOrder: 0 },
  { id: "c-errands", name: "Errands", creationOrder: 1 },
];

const task: Task = {
  id: "t-1",
  title: "Buy seeds",
  duration: 20,
  energyRequired: "low",
  location: "anywhere",
  status: "pending",
  priority: 3,
  priorityUpdatedAt: "2026-12-01T00:00:00.000Z",
  dueDate: null,
  inheritedDueDate: null,
  contextId: null,
  inheritedContextId: null,
  lastSuggestedAt: null,
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-19T12:00:00.000Z") });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("TaskCard", () => {
  it("shows the task's own due date and context over inherited ones", () => {
    const ownAndInherited = {
      ...task,
      dueDate: "2027-02-01T00:00:00.000Z",
      inheritedDueDate: "2027-03-01T00:00:00.000Z",
      contextId: "c-errands",
      inheritedContextId: "c-garden",
    };
    render(<TaskCard task={ownAndInherited} contexts={contexts} />);

    expect(screen.getByText("1 Feb 2027")).toBeTruthy();
    expect(screen.getByText("Errands")).toBeTruthy();
    expect(screen.queryByText("Garden")).toBeNull();
  });

  it("shows inherited ones when the task has none of its own", () => {
    const inheritedOnly = { ...task, inheritedDueDate: "2027-03-01T00:00:00.000Z", inheritedContextId: "c-garden" };
    render(<TaskCard task={inheritedOnly} contexts={contexts} />);

    expect(screen.getByText("1 Mar 2027")).toBeTruthy();
    expect(screen.getByText("Garden")).toBeTruthy();
  });

  it("shows neither when there are none", () => {
    render(<TaskCard task={task} contexts={contexts} />);

    expect(screen.queryByRole("img", { name: "Due" })).toBeNull();
    expect(screen.queryByText("Garden")).toBeNull();
  });

  it("shows the context as the first breadcrumb", () => {
    const taskInProject = { ...task, contextId: "c-garden", ancestors: [{ id: "p-1", title: "Home projects" }] };
    render(<TaskCard task={taskInProject} contexts={contexts} />);

    const context = screen.getByText("Garden");
    const project = screen.getByText("Home projects");
    expect(context.compareDocumentPosition(project) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it.each([
    ["without the year when it's this year", "2026-12-31T00:00:00.000Z", "31 Dec"],
    ["with the year when it's a later one", "2027-01-01T00:00:00.000Z", "1 Jan 2027"],
    ["with the year when it's an earlier one", "2025-12-31T00:00:00.000Z", "31 Dec 2025"],
  ])("shows the due date %s", (_, dueDate, shownDate) => {
    render(<TaskCard task={{ ...task, dueDate }} />);

    expect(screen.getByRole("img", { name: "Due" })).toBeTruthy();
    expect(screen.getByText(shownDate)).toBeTruthy();
  });
});
