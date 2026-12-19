import { describe, it, expect } from "vitest";
import { buildSubtaskCreationUrl, readSubtaskParent, type SubtaskParent } from "./subtaskCreationUrl";

function readFromUrl(url: string) {
  return readSubtaskParent(new URL(url, "http://localhost").searchParams);
}

describe("subtask creation URL", () => {
  it.each<[string, SubtaskParent]>([
    ["a parent with a due date", { id: "t-1", title: "Renovate the kitchen", dueDate: "2027-03-01" }],
    ["a parent with no due date", { id: "t-1", title: "Renovate the kitchen", dueDate: null }],
    ["a title with URL characters", { id: "t-1", title: "Paint & tiles? 50% = done + #1", dueDate: null }],
  ])("reads back what was built: %s", (_, parent) => {
    const url = buildSubtaskCreationUrl(parent);

    expect(url.startsWith("/tasks/new?")).toBe(true);
    expect(readFromUrl(url)).toEqual(parent);
  });

  it("reads no parent from a URL without one", () => {
    expect(readFromUrl("/tasks/new")).toBeNull();
  });
});
