import type { Decorator } from "@storybook/react-vite";

/** Shows a story as wide as the narrowest screen the app supports, with the screen's edge marked. */
export const withNarrowScreen: Decorator = (Story) => (
  <div style={{ width: 320, outline: "1px dashed var(--color-border)" }}>
    <Story />
  </div>
);

/** The same screen, for a component that gets its side padding from the page around it. */
export const withNarrowPaddedScreen: Decorator = (Story) => (
  <div style={{ width: 320, boxSizing: "border-box", padding: 16, outline: "1px dashed var(--color-border)" }}>
    <Story />
  </div>
);
