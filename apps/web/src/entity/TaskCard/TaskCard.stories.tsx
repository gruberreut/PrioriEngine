import type { Meta, StoryObj } from "@storybook/react-vite";
import { withNarrowPaddedScreen } from "../../../.storybook/withNarrowScreen";
import { TASK_ACTIONS } from "./taskActions";
import { TaskCard, type TaskAction } from "./TaskCard";

const contexts = [
  { id: "context-id-physical", name: "Physical", creationOrder: 0 },
  { id: "context-id-garden", name: "Garden", creationOrder: 1 },
];

const task = {
  id: "task-1",
  title: "Repot the tomato seedlings",
  duration: 30,
  energyRequired: "medium" as const,
  location: "home" as const,
  status: "pending" as const,
  priority: 3,
  priorityUpdatedAt: "2026-06-01T00:00:00.000Z",
  dueDate: null,
  lastSuggestedAt: null,
  contextId: "context-id-physical",
  inheritedContextId: null,
  inheritedDueDate: null,
};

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

const inProgressActions: TaskAction[] = [TASK_ACTIONS.complete, TASK_ACTIONS.snooze, TASK_ACTIONS.delete];

const sampleActions: TaskAction[] = [
  TASK_ACTIONS.start,
  TASK_ACTIONS.edit,
  TASK_ACTIONS.snooze,
  TASK_ACTIONS.complete,
  TASK_ACTIONS.delete,
];

const defaultArgs = {
  task,
  contexts,
  breakdown,
  explain: false,
  flavor: "outlined" as const,
  selected: false,
  showActionLabels: false,
};

const meta: Meta<typeof TaskCard> = {
  title: "Entity/TaskCard",
  component: TaskCard,
  argTypes: {
    onSelect: { action: "onSelect" },
    onAction: { action: "onAction" },
  },
};

export default meta;

// Appearance

export const Default: StoryObj<typeof TaskCard> = {
  args: defaultArgs,
};

export const Flavors: StoryObj<typeof TaskCard> = {
  render: (args) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <TaskCard {...args} flavor="outlined" />
      <TaskCard {...args} flavor="flat" />
    </div>
  ),
  args: defaultArgs,
};

// State

export const Selected: StoryObj<typeof TaskCard> = {
  args: { ...defaultArgs, selected: true },
};

export const InProgress: StoryObj<typeof TaskCard> = {
  args: { ...defaultArgs, flavor: "flat", task: { ...task, status: "in_progress" }, actions: inProgressActions },
};

export const Completed: StoryObj<typeof TaskCard> = {
  args: { ...defaultArgs, task: { ...task, status: "completed" }, actions: sampleActions },
};

// Explain

export const ExplainOn: StoryObj<typeof TaskCard> = {
  args: { ...defaultArgs, explain: true },
};

// Actions

export const WithActions: StoryObj<typeof TaskCard> = {
  args: { ...defaultArgs, actions: sampleActions },
};

export const WithActionLabels: StoryObj<typeof TaskCard> = {
  args: { ...defaultArgs, actions: sampleActions, showActionLabels: true },
};

/** Every action there is. No screen shows them all together. */
export const AllActions: StoryObj<typeof TaskCard> = {
  args: { ...defaultArgs, actions: Object.values(TASK_ACTIONS), showActionLabels: true },
};

/** Buttons that don't fit wrap onto a second row. */
export const ActionsOnNarrowScreen: StoryObj<typeof TaskCard> = {
  args: { ...defaultArgs, actions: sampleActions },
  decorators: [withNarrowPaddedScreen],
};

export const ActionLabelsOnNarrowScreen: StoryObj<typeof TaskCard> = {
  args: { ...defaultArgs, actions: sampleActions, showActionLabels: true },
  decorators: [withNarrowPaddedScreen],
};

// Location

export const LocationHome: StoryObj<typeof TaskCard> = {
  args: { ...defaultArgs, task: { ...task, location: "home" } },
};

export const LocationInPerson: StoryObj<typeof TaskCard> = {
  args: { ...defaultArgs, task: { ...task, location: "in-person", title: "Go to Nature food store" } },
};

export const LocationAnywhere: StoryObj<typeof TaskCard> = {
  args: { ...defaultArgs, task: { ...task, location: "anywhere", title: "Read a page in French" } },
};

// Due date and context

const thisYear = new Date().getFullYear();

export const DueThisYear: StoryObj<typeof TaskCard> = {
  args: { ...defaultArgs, task: { ...task, dueDate: `${thisYear}-03-01T00:00:00.000Z` } },
};

/** The year is shown only when it isn't the current one. */
export const DueNextYear: StoryObj<typeof TaskCard> = {
  args: { ...defaultArgs, task: { ...task, dueDate: `${thisYear + 1}-03-01T00:00:00.000Z` } },
};

/** Neither is set on the task, so the nearest ancestor's are shown. */
export const InheritedDueDateAndContext: StoryObj<typeof TaskCard> = {
  args: {
    ...defaultArgs,
    task: {
      ...task,
      contextId: null,
      inheritedContextId: "context-id-garden",
      inheritedDueDate: "2027-03-01T00:00:00.000Z",
      ancestors: [{ id: "home", title: "Home projects" }],
    },
  },
};

// Ancestors

export const WithAncestors: StoryObj<typeof TaskCard> = {
  args: {
    ...defaultArgs,
    task: {
      ...task,
      title: "Water the seedlings",
      ancestors: [
        { id: "home", title: "Home projects" },
        { id: "garden", title: "Garden" },
      ],
    },
  },
};

export const WithDeepAncestors: StoryObj<typeof TaskCard> = {
  args: {
    ...defaultArgs,
    task: {
      ...task,
      title: "10-min jog",
      ancestors: [
        { id: "personal", title: "Personal" },
        { id: "health", title: "Health & fitness" },
        { id: "routine", title: "Morning routine" },
      ],
    },
  },
};

// Edge cases

export const LongTitle: StoryObj<typeof TaskCard> = {
  args: { ...defaultArgs, task: { ...task, title: "Research and compare three different composting methods suitable for a small urban balcony garden" } },
};

export const LongTitleWithActions: StoryObj<typeof TaskCard> = {
  args: { ...defaultArgs, task: { ...task, title: "Research and compare three different composting methods suitable for a small urban balcony garden" }, actions: sampleActions },
};
