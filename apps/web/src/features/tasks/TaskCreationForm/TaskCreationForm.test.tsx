// @vitest-environment jsdom
import { describe, it, expect, vi, beforeAll } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TaskCreationForm, type TaskCreationFormProps } from "./TaskCreationForm";
import type { ContextItem } from "../../../types/context";

const garden: ContextItem = { id: "c-garden", name: "Garden", creationOrder: 0 };
const work: ContextItem = { id: "c-work", name: "Work", creationOrder: 1 };

const defaultProps: TaskCreationFormProps = {
  contexts: [garden, work],
  onSubmit: () => {},
  onCancel: () => {},
  onCreateContext: () => ({ status: "not_created", reason: "list_not_loaded" }),
  getProposedDueDate: () => "2027-01-15",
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

async function openNewContextField() {
  await userEvent.click(screen.getByRole("button", { name: "Context" }));
  await userEvent.click(screen.getByRole("option", { name: "New context…" }));
}

function contextTrigger() {
  return screen.getByRole("button", { name: "Context" });
}

describe("TaskCreationForm", () => {
  describe("adding a context", () => {
    it("shows that a name is taken as the user types, and disables Add", async () => {
      render(<TaskCreationForm {...defaultProps} />);
      await openNewContextField();

      await userEvent.type(screen.getByRole("textbox", { name: "Context name" }), " Garden");

      expect(screen.getByText('"Garden" already exists')).toBeTruthy();
      expect(screen.getByRole("button", { name: "Add" })).toHaveProperty("disabled", true);
    });

    it("keeps Add disabled for an empty name", async () => {
      render(<TaskCreationForm {...defaultProps} />);
      await openNewContextField();

      await userEvent.type(screen.getByRole("textbox", { name: "Context name" }), "   ");

      expect(screen.getByRole("button", { name: "Add" })).toHaveProperty("disabled", true);
    });

    it("disables Add while addContextDisabled, and Enter sends nothing either", async () => {
      const onCreateContext = vi.fn();
      render(<TaskCreationForm {...defaultProps} onCreateContext={onCreateContext} addContextDisabled />);
      await openNewContextField();

      await userEvent.type(screen.getByRole("textbox", { name: "Context name" }), "Errands{Enter}");

      expect(screen.getByRole("button", { name: "Add" })).toHaveProperty("disabled", true);
      expect(onCreateContext).not.toHaveBeenCalled();
    });

    it("selects a created context and closes the field", async () => {
      const errands: ContextItem = { id: "c-errands", name: "Errands", creationOrder: null };
      const onCreateContext = vi.fn(() => ({ status: "created" as const, context: errands }));
      const { rerender } = render(<TaskCreationForm {...defaultProps} onCreateContext={onCreateContext} />);
      await openNewContextField();

      await userEvent.type(screen.getByRole("textbox", { name: "Context name" }), "Errands");
      await userEvent.click(screen.getByRole("button", { name: "Add" }));
      // The store adds it to the list, which comes back as a prop.
      rerender(<TaskCreationForm {...defaultProps} contexts={[garden, work, errands]} onCreateContext={onCreateContext} />);

      expect(onCreateContext).toHaveBeenCalledExactlyOnceWith("Errands");
      expect(screen.queryByRole("textbox", { name: "Context name" })).toBeNull();
      expect(contextTrigger().textContent).toBe("Errands");
    });

    it("selects the existing context, with a message, when the create finds a duplicate", async () => {
      // The store's list has "Work" before the form's props catch up.
      const onCreateContext = vi.fn(() => ({ status: "duplicate" as const, existing: work }));
      const { rerender } = render(<TaskCreationForm {...defaultProps} contexts={[garden]} onCreateContext={onCreateContext} />);
      await openNewContextField();

      await userEvent.type(screen.getByRole("textbox", { name: "Context name" }), "Work{Enter}");
      rerender(<TaskCreationForm {...defaultProps} contexts={[garden, work]} onCreateContext={onCreateContext} />);

      expect(contextTrigger().textContent).toBe("Work");
      expect(screen.getByText(`"Work" already exists`)).toBeTruthy();
      expect(screen.queryByRole("textbox", { name: "Context name" })).toBeNull();
    });

    it("keeps the field open when the context isn't created", async () => {
      render(<TaskCreationForm {...defaultProps} />);
      await openNewContextField();

      await userEvent.type(screen.getByRole("textbox", { name: "Context name" }), "Errands");
      await userEvent.click(screen.getByRole("button", { name: "Add" }));

      expect(screen.getByRole("textbox", { name: "Context name" })).toBeTruthy();
    });

    it("reports each change to the new context's name", async () => {
      const onNewContextNameChange = vi.fn();
      render(<TaskCreationForm {...defaultProps} onNewContextNameChange={onNewContextNameChange} />);
      await openNewContextField();

      await userEvent.type(screen.getByRole("textbox", { name: "Context name" }), "Ab");

      expect(onNewContextNameChange.mock.calls).toEqual([["A"], ["Ab"]]);
    });
  });

  describe("a context merged into an existing one", () => {
    const resolveContextId = (id: string) => (id === "c-sent" ? work.id : id);

    it("shows the existing context selected, with the server's message", () => {
      render(
        <TaskCreationForm
          {...defaultProps}
          inheritedContextId="c-sent"
          resolveContextId={resolveContextId}
          contextNameTakenOnServer="Work"
        />,
      );

      expect(contextTrigger().textContent).toBe("Work");
      expect(screen.getByText(`"Work" already exists`)).toBeTruthy();
    });

    it("hides the message once another context is selected", async () => {
      render(
        <TaskCreationForm
          {...defaultProps}
          inheritedContextId="c-sent"
          resolveContextId={resolveContextId}
          contextNameTakenOnServer="Work"
        />,
      );

      await userEvent.click(contextTrigger());
      await userEvent.click(screen.getByRole("option", { name: "Garden" }));

      expect(screen.queryByText(`"Work" already exists`)).toBeNull();
    });

    it("submits the existing context's id for a context the user created", async () => {
      const onSubmit = vi.fn();
      const sent: ContextItem = { id: "c-sent", name: "Work", creationOrder: null };
      const props = {
        ...defaultProps,
        onSubmit,
        resolveContextId,
        onCreateContext: () => ({ status: "created" as const, context: sent }),
      };
      const { rerender } = render(<TaskCreationForm {...props} contexts={[garden]} />);
      await openNewContextField();
      await userEvent.type(screen.getByRole("textbox", { name: "Context name" }), "Work{Enter}");
      rerender(<TaskCreationForm {...props} contexts={[garden, work]} />);

      await userEvent.type(screen.getByRole("textbox", { name: "Title" }), "Write report");
      await userEvent.click(screen.getByRole("button", { name: "Save task" }));

      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ contextId: work.id }));
    });
  });

  describe("a selected context that's no longer in the list", () => {
    it("isn't shown, and a context is required again", async () => {
      const onSubmit = vi.fn();
      render(<TaskCreationForm {...defaultProps} inheritedContextId="c-dropped" onSubmit={onSubmit} />);

      expect(contextTrigger().textContent).not.toContain("c-dropped");
      await userEvent.type(screen.getByRole("textbox", { name: "Title" }), "Write report");
      await userEvent.click(screen.getByRole("button", { name: "Save task" }));

      expect(screen.getByText("Context is required")).toBeTruthy();
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  describe("a task with no context of its own or inherited", () => {
    const save = () => userEvent.click(screen.getByRole("button", { name: "Save task" }));

    async function renderWithTitle() {
      const onSubmit = vi.fn();
      render(<TaskCreationForm {...defaultProps} onSubmit={onSubmit} />);
      await userEvent.type(screen.getByRole("textbox", { name: "Title" }), "Write report");
      return onSubmit;
    }

    it("isn't submitted, and the context field says one is required", async () => {
      const onSubmit = await renderWithTitle();

      await save();

      expect(screen.getByText("Context is required")).toBeTruthy();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it("is submitted once the user picks a context, which clears the error", async () => {
      const onSubmit = await renderWithTitle();
      await save();

      await userEvent.click(contextTrigger());
      await userEvent.click(screen.getByRole("option", { name: "Work" }));

      expect(screen.queryByText("Context is required")).toBeNull();
      await save();
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ contextId: work.id }));
    });

    it("offers no choice that leaves the task without a context", async () => {
      render(<TaskCreationForm {...defaultProps} />);

      await userEvent.click(contextTrigger());

      expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
        "Garden",
        "Work",
        "New context…",
      ]);
    });
  });

  describe("an inherited context", () => {
    async function saveWith(chooseContext: () => Promise<void>) {
      const onSubmit = vi.fn();
      render(<TaskCreationForm {...defaultProps} inheritedContextId={garden.id} onSubmit={onSubmit} />);
      await chooseContext();
      const shownContext = contextTrigger().textContent;
      await userEvent.type(screen.getByRole("textbox", { name: "Title" }), "Buy seeds");
      await userEvent.click(screen.getByRole("button", { name: "Save task" }));
      return { shownContext, submitted: onSubmit.mock.calls[0]![0] };
    }

    async function choose(name: string) {
      await userEvent.click(contextTrigger());
      await userEvent.click(screen.getByRole("option", { name }));
    }

    it("is shown, and submitted as none so it stays inherited", async () => {
      const { shownContext, submitted } = await saveWith(async () => {});

      expect(shownContext).toBe("Garden");
      expect(submitted).toMatchObject({ contextId: null });
    });

    it("is replaced by the one the user picks", async () => {
      const { shownContext, submitted } = await saveWith(() => choose("Work"));

      expect(shownContext).toBe("Work");
      expect(submitted).toMatchObject({ contextId: work.id });
    });

    it("comes back when the picked context leaves the list", async () => {
      const onSubmit = vi.fn();
      const props = { ...defaultProps, inheritedContextId: garden.id, onSubmit };
      const { rerender } = render(<TaskCreationForm {...props} />);
      await choose("Work");
      rerender(<TaskCreationForm {...props} contexts={[garden]} />);

      expect(contextTrigger().textContent).toBe("Garden");
      await userEvent.type(screen.getByRole("textbox", { name: "Title" }), "Buy seeds");
      await userEvent.click(screen.getByRole("button", { name: "Save task" }));
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ contextId: null }));
    });
  });

  describe("the due date of an urgent task", () => {
    const withContext = { ...defaultProps, inheritedContextId: garden.id };

    async function renderWithTitle(onSubmit: TaskCreationFormProps["onSubmit"], inheritedDueDate?: string) {
      render(<TaskCreationForm {...withContext} onSubmit={onSubmit} inheritedDueDate={inheritedDueDate} />);
      await userEvent.type(screen.getByRole("textbox", { name: "Title" }), "File the tax return");
    }

    // A date input has no role, and userEvent can't clear one reliably in jsdom.
    function setDueDate(value: string) {
      fireEvent.change(screen.getByLabelText("Due date"), { target: { value } });
    }

    const choosePriority = (name: string) => userEvent.click(screen.getByRole("radio", { name }));
    const save = () => userEvent.click(screen.getByRole("button", { name: "Save task" }));

    it("submits the proposed date when it's left unchanged", async () => {
      const onSubmit = vi.fn();
      await renderWithTitle(onSubmit);

      await choosePriority("Urgent");
      expect(screen.getByLabelText("Due date")).toHaveProperty("value", "2027-01-15");
      await save();

      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ priority: 1, dueDate: "2027-01-15" }));
    });

    it("starts empty and requires a date when none is proposed", async () => {
      const onSubmit = vi.fn();
      render(<TaskCreationForm {...withContext} onSubmit={onSubmit} getProposedDueDate={() => null} />);
      await userEvent.type(screen.getByRole("textbox", { name: "Title" }), "File the tax return");

      await choosePriority("Urgent");
      expect(screen.getByLabelText("Due date")).toHaveProperty("value", "");
      await save();

      expect(screen.getByText("Due date is required")).toBeTruthy();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it("submits the date the user picks", async () => {
      const onSubmit = vi.fn();
      await renderWithTitle(onSubmit);

      await choosePriority("Urgent");
      setDueDate("2027-03-01");
      await save();

      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ dueDate: "2027-03-01" }));
    });

    it("submits no due date once another priority hides it", async () => {
      const onSubmit = vi.fn();
      await renderWithTitle(onSubmit);

      await choosePriority("Urgent");
      await choosePriority("Soon");
      await save();

      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ priority: 3, dueDate: null }));
    });

    it("requires a date when the user clears it", async () => {
      const onSubmit = vi.fn();
      await renderWithTitle(onSubmit);

      await choosePriority("Urgent");
      setDueDate("");
      await save();

      expect(screen.getByText("Due date is required")).toBeTruthy();
      expect(onSubmit).not.toHaveBeenCalled();

      setDueDate("2027-03-01");
      expect(screen.queryByText("Due date is required")).toBeNull();
    });

    it("shows an inherited due date, and submits none so it stays inherited", async () => {
      const onSubmit = vi.fn();
      await renderWithTitle(onSubmit, "2027-03-01");

      await choosePriority("Urgent");
      expect(screen.getByLabelText("Due date")).toHaveProperty("value", "2027-03-01");
      await save();

      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ priority: 1, dueDate: null }));
    });

    it("submits the subtask's own date when the user changes the inherited one", async () => {
      const onSubmit = vi.fn();
      await renderWithTitle(onSubmit, "2027-03-01");

      await choosePriority("Urgent");
      setDueDate("2027-02-01");
      await save();

      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ dueDate: "2027-02-01" }));
    });

    it("goes back to inheriting when the user clears the date", async () => {
      const onSubmit = vi.fn();
      await renderWithTitle(onSubmit, "2027-03-01");

      await choosePriority("Urgent");
      setDueDate("");
      await save();

      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ dueDate: null }));
    });
  });

  describe("saving", () => {
    it("disables Save while submitDisabled", () => {
      render(<TaskCreationForm {...defaultProps} submitDisabled />);

      expect(screen.getByRole("button", { name: "Save task" })).toHaveProperty("disabled", true);
    });

    it("requires a title", async () => {
      const onSubmit = vi.fn();
      render(<TaskCreationForm {...defaultProps} onSubmit={onSubmit} />);

      await userEvent.click(screen.getByRole("button", { name: "Save task" }));

      expect(screen.getByText("Title is required")).toBeTruthy();
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });
});
