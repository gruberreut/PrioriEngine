// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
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

    expect(screen.getByText("Due 1 Feb 2027")).toBeTruthy();
    expect(screen.getByText("Errands")).toBeTruthy();
    expect(screen.queryByText("Garden")).toBeNull();
  });

  it("shows inherited ones when the task has none of its own", () => {
    const inheritedOnly = { ...task, inheritedDueDate: "2027-03-01T00:00:00.000Z", inheritedContextId: "c-garden" };
    render(<TaskCard task={inheritedOnly} contexts={contexts} />);

    expect(screen.getByText("Due 1 Mar 2027")).toBeTruthy();
    expect(screen.getByText("Garden")).toBeTruthy();
  });

  it("shows neither when there are none", () => {
    render(<TaskCard task={task} contexts={contexts} />);

    expect(screen.queryByText(/^Due/)).toBeNull();
    expect(screen.queryByText("Garden")).toBeNull();
  });
});
