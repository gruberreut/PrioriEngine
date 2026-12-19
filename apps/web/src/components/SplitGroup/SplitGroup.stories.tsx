import { useArgs } from "storybook/preview-api";
import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { SplitGroup } from "./SplitGroup";
import { Icon } from "../Icon/Icon";
import { FlameLow } from "../../assets/icons/FlameLow";
import { FlameMedium } from "../../assets/icons/FlameMedium";
import { FlameHigh } from "../../assets/icons/FlameHigh";

const threeWayOptions = [
  { label: "Today", value: "today" },
  { label: "This week", value: "week" },
  { label: "Someday", value: "someday" },
];

const withIconsOptions = [
  { label: "low", value: "low", icon: <Icon asset={FlameLow} label="Low" size={20} /> },
  { label: "medium", value: "medium", icon: <Icon asset={FlameMedium} label="Medium" size={20} /> },
  { label: "high", value: "high", icon: <Icon asset={FlameHigh} label="High" size={20} /> },
];

const twoWayOptions = [
  { label: "Light", value: "light" },
  { label: "Dark", value: "dark" },
];

const fiveWayOptions = [
  { label: "Mon", value: "mon" },
  { label: "Tue", value: "tue" },
  { label: "Wed", value: "wed" },
  { label: "Thu", value: "thu" },
  { label: "Fri", value: "fri" },
];

const fiveWayArgs = { options: fiveWayOptions, value: "wed", label: "Day", disabled: false };

const defaultArgs = {
  options: threeWayOptions,
  value: "week",
  label: "Due",
  disabled: false,
};

/** Outlines and labels the container, because its width decides between pills and radios. */
function inOutlinedContainer(width: number): Decorator {
  return (Story) => (
    <div style={{ width }}>
      <div style={{ marginBottom: "var(--space-2)", fontSize: "var(--font-size-meta)", color: "var(--color-text-muted)" }}>
        Container: {width}px wide
      </div>
      <div style={{ outline: "1px dashed var(--color-text-muted)", outlineOffset: 4 }}>
        <Story />
      </div>
    </div>
  );
}

const meta: Meta<typeof SplitGroup> = {
  title: "Atomic/SplitGroup",
  component: SplitGroup,
  argTypes: {
    onChange: { action: "onChange" },
  },
};

export default meta;

type Story = StoryObj<typeof SplitGroup>;

const render: Story["render"] = (args) => {
  const [{ value }, updateArgs] = useArgs<{ value: string }>();
  return (
    <SplitGroup
      {...args}
      value={value}
      onChange={(val) => {
        updateArgs({ value: val });
        args.onChange?.(val);
      }}
    />
  );
};

export const ThreeWay: Story = {
  args: defaultArgs,
  render,
};

export const TwoWay: Story = {
  args: { ...defaultArgs, options: twoWayOptions, value: "light", label: "Theme" },
  render,
};

export const Disabled: Story = {
  args: { ...defaultArgs, disabled: true },
  render,
};

export const WithIcons: Story = {
  args: { ...defaultArgs, options: withIconsOptions, value: "medium", label: "Energy" },
  render,
};

/** From 320px up, five options are shown as pills. */
export const FiveOptionsIn360px: Story = {
  name: "Five options in 360px: pills",
  args: fiveWayArgs,
  render,
  decorators: [inOutlinedContainer(360)],
};

/** Below 320px, five options are shown as a radio list. */
export const FiveOptionsIn300px: Story = {
  name: "Five options in 300px: radio list",
  args: fiveWayArgs,
  render,
  decorators: [inOutlinedContainer(300)],
};

/** Up to four options stay pills down to 200px. */
export const ThreeOptionsIn300px: Story = {
  name: "Three options in 300px: pills",
  args: defaultArgs,
  render,
  decorators: [inOutlinedContainer(300)],
};

/** Below 200px, up to four options are shown as a radio list too. */
export const ThreeOptionsIn180px: Story = {
  name: "Three options in 180px: radio list",
  args: defaultArgs,
  render,
  decorators: [inOutlinedContainer(180)],
};
