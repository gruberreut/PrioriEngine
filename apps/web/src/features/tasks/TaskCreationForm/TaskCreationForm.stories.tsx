import { fn, userEvent, within } from "storybook/test";
import { useArgs } from "storybook/preview-api";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { TaskCreationForm, type TaskCreationFormProps } from "./TaskCreationForm";
import { isContextNameTaken } from "../../../domain/contexts";
import type { ContextItem } from "../../../types/context";

const existingContexts: ContextItem[] = [
  { id: "ctx-1", name: "Learning", creationOrder: 0 },
  { id: "ctx-2", name: "Creativity", creationOrder: 1 },
  { id: "ctx-3", name: "Projects", creationOrder: 2 },
  { id: "ctx-4", name: "Physical", creationOrder: 3 },
];

const defaultArgs = {
  contexts: existingContexts,
  contextNameTakenOnServer: null,
  addContextDisabled: false,
  submitDisabled: false,
  inheritedDueDate: null,
  getProposedDueDate: () => "2027-01-15",
};

// Stands in for the store: Add appends the new context to `contexts`, the way
// useCreateContext adds it to the cached list, and the form receives it back
// as a prop.
const render: Story["render"] = (args) => {
  const [{ contexts }, updateArgs] = useArgs<{ contexts: ContextItem[] }>();
  return (
    <TaskCreationForm
      {...args}
      contexts={contexts}
      onCreateContext={(name) => {
        args.onCreateContext(name);
        const existing = isContextNameTaken(name, contexts);
        if (existing) return { status: "duplicate", existing };
        const context: ContextItem = { id: `ctx-${crypto.randomUUID()}`, name: name.trim(), creationOrder: null };
        updateArgs({ contexts: [...contexts, context] });
        return { status: "created", context };
      }}
    />
  );
};

const meta: Meta<typeof TaskCreationForm> = {
  title: "Features/Tasks/TaskCreationForm",
  component: TaskCreationForm,
  render,
  argTypes: {
    onSubmit: { action: "onSubmit" },
    onCancel: { action: "onCancel" },
    onCreateContext: { action: "onCreateContext" },
    onNewContextNameChange: { action: "onNewContextNameChange" },
  },
  args: {
    onSubmit: fn(),
    onCancel: fn(),
    onCreateContext: fn() as unknown as TaskCreationFormProps["onCreateContext"],
    onNewContextNameChange: fn(),
  },
  decorators: [
    (Story) => (
      <div style={{ padding: "24px" }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof TaskCreationForm>;

export const Default: Story = {
  args: defaultArgs,
};

/** Saving with no context picked or inherited: the context field shows its error, and nothing is submitted. */
export const ContextRequired: Story = {
  args: defaultArgs,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("textbox", { name: "Title" }), "Write report");
    await userEvent.click(canvas.getByRole("button", { name: "Save task" }));
  },
};

/** A subtask of a project with a context: shows that context, and saving leaves it inherited. */
export const InheritedContext: Story = {
  args: { ...defaultArgs, inheritedContextId: "ctx-3" },
};

/** 320x568: nothing overflows sideways, also with the new context field open. Priority shows radios. */
export const SmallPhone: Story = {
  args: defaultArgs,
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Context" }));
    await userEvent.click(await canvas.findByRole("option", { name: "New context…" }));
  },
};

/** The context list hasn't loaded, or a context create is being sent: Add is disabled. */
export const AddContextDisabled: Story = {
  args: { ...defaultArgs, addContextDisabled: true },
};

/** A task create is being sent: Save is disabled. */
export const SubmitDisabled: Story = {
  args: { ...defaultArgs, submitDisabled: true },
};

// Priority is the form's own state, so the stories select Urgent the way a user does.
// SplitGroup shows radios when narrow and buttons when wide; the hidden set has no role.
const chooseUrgent: Story["play"] = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const urgentOption =
    canvas.queryByRole("radio", { name: "Urgent" }) ?? canvas.getByRole("button", { name: "Urgent" });
  await userEvent.click(urgentOption);
};

/** An urgent subtask of a project with a deadline: shows that date, and saving leaves it inherited. */
export const InheritedDueDate: Story = {
  args: { ...defaultArgs, inheritedDueDate: "2027-03-01" },
  play: chooseUrgent,
};

/** An urgent subtask whose parent couldn't be loaded: the date starts empty, and the user has to pick one. */
export const NoProposedDueDate: Story = {
  args: { ...defaultArgs, getProposedDueDate: () => null },
  play: chooseUrgent,
};

/**
 * The server found a new context's name taken after it was sent, and merged it
 * into the existing context: the form shows that one selected, with the message.
 */
export const ContextNameTakenOnServer: Story = {
  args: {
    ...defaultArgs,
    inheritedContextId: "ctx-sent",
    resolveContextId: (id: string) => (id === "ctx-sent" ? "ctx-1" : id),
    contextNameTakenOnServer: "Learning",
  },
};
