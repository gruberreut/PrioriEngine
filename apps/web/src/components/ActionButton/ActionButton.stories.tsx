import type { Meta, StoryObj } from "@storybook/react-vite";
import { Trash } from "../../assets/icons/Trash";
import { ActionButton } from "./ActionButton";

const defaultArgs = {
  iconAsset: Trash,
  label: "Delete",
  showLabel: false,
  disabled: false,
};

const meta: Meta<typeof ActionButton> = {
  title: "Atomic/ActionButton",
  component: ActionButton,
  argTypes: {
    onClick: { action: "onClick" },
  },
};

export default meta;

export const Default: StoryObj<typeof ActionButton> = {
  args: defaultArgs,
};

export const WithLabel: StoryObj<typeof ActionButton> = {
  args: { ...defaultArgs, showLabel: true },
};

export const Colored: StoryObj<typeof ActionButton> = {
  args: { ...defaultArgs, showLabel: true, color: "var(--color-action-delete)" },
};

export const LongLabel: StoryObj<typeof ActionButton> = {
  args: { ...defaultArgs, showLabel: true, label: "Delete subtasks too" },
};

export const Disabled: StoryObj<typeof ActionButton> = {
  args: { ...defaultArgs, showLabel: true, color: "var(--color-action-delete)", disabled: true },
};
