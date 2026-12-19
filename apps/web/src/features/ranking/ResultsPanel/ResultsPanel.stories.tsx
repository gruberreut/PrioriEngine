import type { Meta, StoryObj } from "@storybook/react-vite";
import { withNarrowPaddedScreen } from "../../../../.storybook/withNarrowScreen";
import { ResultsPanel } from "./ResultsPanel";

const baseFields = {
  location: "anywhere" as const,
  status: "pending" as const,
  priority: 3,
  priorityUpdatedAt: "2026-06-01T00:00:00.000Z",
  dueDate: null,
  lastSuggestedAt: null,
  contextId: null,
  inheritedContextId: null,
  inheritedDueDate: null,
};

const task1 = { id: "t1", title: "Repot the tomato seedlings", duration: 30, energyRequired: "medium" as const, ...baseFields, contextId: "context-id-garden" };
const task2 = { id: "t2", title: "Write weekly review", duration: 20, energyRequired: "low" as const, ...baseFields, contextId: "context-id-admin" };
const task3 = { id: "t3", title: "Fix flaky CI test", duration: 15, energyRequired: "high" as const, ...baseFields, contextId: "context-id-dev" };

const breakdown = {
  priorityScore: 0.80,
  urgencyScore: 0.60,
  energyScore: 0.50,
  durationMatch: "exact" as const,
  flowBonus: 0.20,
  suggestionPenalty: 0,
  totalScore: 2.10,
  reasons: ["High priority", "Due soon"],
};

const contexts = [
  { id: "context-id-garden", name: "Garden", creationOrder: 0 },
  { id: "context-id-admin", name: "Admin", creationOrder: 1 },
  { id: "context-id-dev", name: "Dev", creationOrder: 2 },
];

const defaultArgs = {
  contexts,
  result: {
    mode: "recommendations" as const,
    tasks: [
      { task: task1, breakdown },
      { task: task2, breakdown },
      { task: task3, breakdown },
    ],
    explain: false,
  },
};

const meta: Meta<typeof ResultsPanel> = {
  title: "Features/Ranking/ResultsPanel",
  component: ResultsPanel,
  argTypes: {
    onBack: { action: "onBack" },
    onSelectTask: { action: "onSelectTask" },
    onInProgressAction: { action: "onInProgressAction" },
    onStartTask: { action: "onStartTask" },
  },
};

export default meta;

export const Default: StoryObj<typeof ResultsPanel> = {
  args: defaultArgs,
};

export const ExplainOn: StoryObj<typeof ResultsPanel> = {
  args: { ...defaultArgs, result: { ...defaultArgs.result, explain: true } },
};

export const InProgressBlock: StoryObj<typeof ResultsPanel> = {
  args: { ...defaultArgs, result: { mode: "in_progress_block", task: task1 } },
};

export const EmptyWithContext: StoryObj<typeof ResultsPanel> = {
  args: { ...defaultArgs, result: { mode: "recommendations", tasks: [], context: "Garden" } },
};

export const EmptyNoContext: StoryObj<typeof ResultsPanel> = {
  args: { ...defaultArgs, result: { mode: "recommendations", tasks: [] } },
};

export const NarrowScreen: StoryObj<typeof ResultsPanel> = {
  args: defaultArgs,
  decorators: [withNarrowPaddedScreen],
};
