import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router-dom";
import type { Task } from "../../../types/task";
import { contextKeys } from "../../../data/contexts";
import { withDataStore } from "../../../../.storybook/withDataStore";
import { InProgressPage } from "./InProgressPage";

function makeTask(overrides: Partial<Task> & Pick<Task, "id" | "title">): Task {
  return {
    duration: 20,
    energyRequired: "medium",
    location: "anywhere",
    status: "in_progress",
    priority: 3,
    priorityUpdatedAt: "2026-01-01T00:00:00Z",
    dueDate: null,
    lastSuggestedAt: null,
    contextId: null,
    inheritedContextId: null,
    inheritedDueDate: null,
    ...overrides,
  };
}

const task = makeTask({ id: "task-1", title: "Deploy to staging", duration: 60, contextId: "context-id-projects" });

const contexts = [
  { id: "context-id-projects", name: "Projects", creationOrder: 0 },
];

const meta: Meta<typeof InProgressPage> = {
  title: "Features/Ranking/InProgressPage",
  component: InProgressPage,
  parameters: { dataStore: { seed: [[contextKeys.all, contexts]] } },
  decorators: [withDataStore, (Story) => <MemoryRouter><Story /></MemoryRouter>],
};

export default meta;

export const Default: StoryObj<typeof InProgressPage> = {
  args: {
    initialState: { status: "loaded", task },
  },
};

export const Loading: StoryObj<typeof InProgressPage> = {
  args: {
    initialState: { status: "loading" },
  },
};

export const Error: StoryObj<typeof InProgressPage> = {
  args: {
    initialState: { status: "error", message: "Failed to load task" },
  },
};
