import type { Meta, StoryObj } from "@storybook/react-vite";
import { ResultsSlide } from "./ResultsSlide";
import type { RankResultMode } from "../ResultsPanel/ResultsPanel";

const baseFields = {
  priority: 3,
  priorityUpdatedAt: "2026-06-01T00:00:00.000Z",
  dueDate: null,
  lastSuggestedAt: null,
  contextId: null,
  inheritedContextId: null,
  inheritedDueDate: null,
};

const mockResult: RankResultMode = {
  mode: "recommendations",
  tasks: [
    {
      task: {
        id: "1",
        title: "Water the garden",
        duration: 15,
        energyRequired: "low",
        location: "home",
        status: "pending",
        ...baseFields,
        contextId: "context-id-physical",
      },
    },
    {
      task: {
        id: "2",
        title: "Read architecture book",
        duration: 30,
        energyRequired: "medium",
        location: "anywhere",
        status: "pending",
        ...baseFields,
        contextId: "context-id-learning",
      },
    },
  ],
  explain: false,
};

const defaultArgs = {
  label: "All",
  state: "loaded" as const,
  result: mockResult,
  contexts: [
    { id: "context-id-physical", name: "Physical", creationOrder: 0 },
    { id: "context-id-learning", name: "Learning", creationOrder: 1 },
  ],
  backgroundColor: "var(--color-slide-0)",
};

const meta: Meta<typeof ResultsSlide> = {
  title: "Features/Ranking/ResultsSlide",
  component: ResultsSlide,
  argTypes: {
    onStartTask: { action: "onStartTask" },
    onInProgressAction: { action: "onInProgressAction" },
  },
};

export default meta;

export const Loaded: StoryObj<typeof ResultsSlide> = {
  args: defaultArgs,
};

export const Idle: StoryObj<typeof ResultsSlide> = {
  args: { ...defaultArgs, state: "idle", result: undefined },
};

export const Loading: StoryObj<typeof ResultsSlide> = {
  args: { ...defaultArgs, state: "loading", result: undefined },
};

export const Error: StoryObj<typeof ResultsSlide> = {
  args: { ...defaultArgs, state: "error", result: undefined },
};

export const ContextLabel: StoryObj<typeof ResultsSlide> = {
  args: { ...defaultArgs, label: "Creativity" },
};

const longListResult: RankResultMode = {
  ...mockResult,
  tasks: Array.from({ length: 10 }, (_, i) => ({
    task: { ...mockResult.tasks[i % 2].task, id: `long-${i}`, title: `Task number ${i + 1}` },
  })),
};

// A fixed-height frame stands in for the carousel page: the heading stays in
// place while the task list scrolls under it.
export const LongListScrolls: StoryObj<typeof ResultsSlide> = {
  args: { ...defaultArgs, result: longListResult },
  decorators: [
    (Story) => (
      <div style={{ height: "420px" }}>
        <Story />
      </div>
    ),
  ],
};
