import type { Meta, StoryObj } from "@storybook/react-vite";
import { withNarrowPaddedScreen } from "../../../../.storybook/withNarrowScreen";
import { InProgressBlock } from "./InProgressBlock";

const task = {
  id: "task-3",
  title: "Repot the tomato seedlings",
  duration: 30,
  energyRequired: "medium" as const,
  location: "home" as const,
  status: "pending" as const,
  priority: 3,
  priorityUpdatedAt: "2026-06-01T00:00:00.000Z",
  dueDate: null,
  lastSuggestedAt: null,
  contextId: "context-id-garden",
  inheritedContextId: null,
  inheritedDueDate: null,
};

const defaultArgs = {
  task,
  contexts: [{ id: "context-id-garden", name: "Garden", creationOrder: 0 }],
};

const meta: Meta<typeof InProgressBlock> = {
  title: "Features/Ranking/InProgressBlock",
  component: InProgressBlock,
  argTypes: {
    onAction: { action: "onAction" },
  },
};

export default meta;

export const Default: StoryObj<typeof InProgressBlock> = {
  args: defaultArgs,
};

export const NarrowScreen: StoryObj<typeof InProgressBlock> = {
  args: defaultArgs,
  decorators: [withNarrowPaddedScreen],
};
