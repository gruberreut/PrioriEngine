// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Task } from "../../../types/task";
import { ResultsPanel } from "./ResultsPanel";

function taskOfLength(id: string, title: string, duration: number): Task {
  return {
    id,
    title,
    duration,
    energyRequired: "medium",
    location: "anywhere",
    status: "pending",
    priority: 5,
    priorityUpdatedAt: "2026-06-01T00:00:00.000Z",
    dueDate: null,
    lastSuggestedAt: null,
    contextId: null,
    inheritedContextId: null,
    inheritedDueDate: null,
  };
}

function shownTitles(): string[] {
  return screen
    .getAllByText(/^Task /)
    .map((element) => element.textContent ?? "");
}

describe("ResultsPanel", () => {
  it("lists recommended tasks shortest first", () => {
    render(
      <ResultsPanel
        result={{
          mode: "recommendations",
          tasks: [
            { task: taskOfLength("a", "Task 30", 30) },
            { task: taskOfLength("b", "Task 10", 10) },
            { task: taskOfLength("c", "Task 20", 20) },
          ],
        }}
      />
    );

    expect(shownTitles()).toEqual(["Task 10", "Task 20", "Task 30"]);
  });

  it("keeps the engine's order for tasks of the same length", () => {
    render(
      <ResultsPanel
        result={{
          mode: "recommendations",
          tasks: [
            { task: taskOfLength("a", "Task first", 20) },
            { task: taskOfLength("b", "Task second", 20) },
            { task: taskOfLength("c", "Task shorter", 10) },
          ],
        }}
      />
    );

    expect(shownTitles()).toEqual(["Task shorter", "Task first", "Task second"]);
  });
});
