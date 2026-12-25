// @vitest-environment jsdom
import { describe, it, expect, vi, beforeAll } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Select, type SelectProps } from "./Select";

const defaultProps: SelectProps = {
  label: "List",
  options: [
    { label: "Today", value: "today" },
    { label: "Someday", value: "someday" },
  ],
  value: undefined,
  onChange: () => {},
  placeholder: "Choose a list",
};

beforeAll(() => {
  // Select measures its container to choose between a menu and a sheet.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});

const trigger = () => screen.getByRole("button", { name: "List" });

async function shownOptions() {
  await userEvent.click(trigger());
  return screen.getAllByRole("option").map((option) => option.textContent);
}

/** Renders the Select inside a form, and returns a function that runs the browser's form check. */
function renderInForm(props: Partial<SelectProps> = {}) {
  const { container } = render(
    <form noValidate>
      <Select {...defaultProps} {...props} />
    </form>,
  );
  const form = container.querySelector("form")!;
  return () => {
    let isFormValid = false;
    act(() => {
      isFormValid = form.checkValidity();
    });
    return isFormValid;
  };
}

describe("Select", () => {
  describe("a placeholder", () => {
    it("is a choice that clears the value", async () => {
      const onChange = vi.fn();
      render(<Select {...defaultProps} value="today" onChange={onChange} />);

      expect(await shownOptions()).toEqual(["Choose a list", "Today", "Someday"]);
      await userEvent.click(screen.getByRole("option", { name: "Choose a list" }));

      expect(onChange).toHaveBeenCalledExactlyOnceWith(undefined);
    });

    it("is only a hint when the field is required", async () => {
      render(<Select {...defaultProps} required />);

      expect(trigger().textContent).toBe("Choose a list");
      expect(await shownOptions()).toEqual(["Today", "Someday"]);
    });
  });

  describe("a required field with nothing picked", () => {
    it("shows no error before the user or the form checks it", () => {
      render(<Select {...defaultProps} required />);

      expect(screen.queryByText("List is required")).toBeNull();
      expect(trigger().getAttribute("aria-invalid")).toBeNull();
    });

    it("shows its error once the user closes it without a pick", async () => {
      render(<Select {...defaultProps} required />);

      await userEvent.click(trigger());
      await userEvent.keyboard("{Escape}");

      expect(trigger().getAttribute("aria-invalid")).toBe("true");
      expect(trigger().getAttribute("aria-describedby")).toBe(screen.getByText("List is required").id);
    });

    it("shows its error, untouched, when the form is checked, and fails the check", () => {
      const checkForm = renderInForm({ required: true });

      expect(checkForm()).toBe(false);
      expect(screen.getByText("List is required")).toBeTruthy();
    });

    it("shows the message it's given in place of the default", () => {
      const checkForm = renderInForm({ required: true, requiredMessage: "Pick a list for this task" });

      checkForm();

      expect(screen.getByText("Pick a list for this task")).toBeTruthy();
    });

    it("counts a value that's no longer among the options as nothing picked", () => {
      const checkForm = renderInForm({ required: true, value: "dropped" });

      expect(checkForm()).toBe(false);
      expect(screen.getByText("List is required")).toBeTruthy();
    });
  });

  describe("a required field with an option picked", () => {
    it("passes the form check and shows no error", () => {
      const checkForm = renderInForm({ required: true, value: "today" });

      expect(checkForm()).toBe(true);
      expect(screen.queryByText("List is required")).toBeNull();
    });

    it("hides the error once the user picks an option", async () => {
      const props = { ...defaultProps, required: true };
      const { rerender } = render(<Select {...props} />);
      await userEvent.click(trigger());
      await userEvent.keyboard("{Escape}");

      rerender(<Select {...props} value="today" />);

      expect(screen.queryByText("List is required")).toBeNull();
    });
  });

  describe("validity changes", () => {
    it("are reported on mount and whenever validity changes, once each", () => {
      const onValidityChange = vi.fn();
      const props = { ...defaultProps, required: true, onValidityChange };
      const { rerender } = render(<Select {...props} />);

      rerender(<Select {...props} value="today" />);
      rerender(<Select {...props} value="someday" />);
      rerender(<Select {...props} value={undefined} />);

      expect(onValidityChange.mock.calls).toEqual([[false], [true], [false]]);
    });

    it("are always valid for a field that isn't required", () => {
      const onValidityChange = vi.fn();
      const checkForm = renderInForm({ onValidityChange });

      expect(checkForm()).toBe(true);
      expect(onValidityChange.mock.calls).toEqual([[true]]);
    });
  });

  describe("an error from the form or the server", () => {
    it("is shown under the field, which is marked invalid and described by it", () => {
      render(<Select {...defaultProps} value="today" error="This list is full" />);

      expect(trigger().getAttribute("aria-invalid")).toBe("true");
      expect(trigger().getAttribute("aria-describedby")).toBe(screen.getByText("This list is full").id);
    });

    it("is shown in place of the required message", () => {
      const checkForm = renderInForm({ required: true, error: "This list is full" });

      checkForm();

      expect(screen.getByText("This list is full")).toBeTruthy();
      expect(screen.queryByText("List is required")).toBeNull();
    });
  });
});
