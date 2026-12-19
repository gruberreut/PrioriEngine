import { useState } from "react";
import { Button } from "../../../components/Button/Button";
import { Select } from "../../../components/Select/Select";
import { TextInput } from "../../../components/TextInput/TextInput";
import { EnergyPicker } from "../../ranking/EnergyPicker/EnergyPicker";
import { LocationPicker } from "../../ranking/LocationPicker/LocationPicker";
import { DurationPicker } from "../DurationPicker/DurationPicker";
import { PriorityPicker } from "../PriorityPicker/PriorityPicker";
import type { ContextItem, CreateContextResult } from "../../../types/context";
import { isContextNameTaken } from "../../../domain/contexts";
import { requiresDueDate } from "../../../domain/tasks";
import { InlineMessage } from "../../../components/InlineMessage/InlineMessage";
import styles from "./TaskCreationForm.module.css";
import type { EnergyLevel, LocationRequirement } from "../../../types/task";

export interface TaskCreationPayload {
  title: string;
  contextId: string | null;
  priority: number;
  dueDate: string | null;
  duration: number;
  energyRequired: EnergyLevel;
  location: LocationRequirement;
}

export interface TaskCreationFormProps {
  contexts: ContextItem[];
  onSubmit: (payload: TaskCreationPayload) => void;
  onCancel: () => void;
  onCreateContext: (name: string) => CreateContextResult;
  onNewContextNameChange?: (name: string) => void;
  contextNameTakenOnServer?: string | null;
  addContextDisabled?: boolean;
  submitDisabled?: boolean;
  /** After the server finds a created context's name taken, maps its id to the existing context's. */
  resolveContextId?: (id: string) => string;
  /** The context a subtask gets from its ancestors when it has none of its own. */
  inheritedContextId?: string | null;
  /** The due date (YYYY-MM-DD) a subtask gets from its ancestors when it has none of its own. */
  inheritedDueDate?: string | null;
  /** The ancestors' due date couldn't be read, so an urgent task needs one the user picks, not a suggested one. */
  isInheritedDueDateUnknown?: boolean;
}

const NEW_CONTEXT_VALUE = "__new__";

const unchangedContextId = (id: string) => id;

/** Tomorrow in the user's time zone, as a date input's value (YYYY-MM-DD). */
function getTomorrow(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const month = String(tomorrow.getMonth() + 1).padStart(2, "0");
  const day = String(tomorrow.getDate()).padStart(2, "0");
  return `${tomorrow.getFullYear()}-${month}-${day}`;
}

export function TaskCreationForm({
  contexts,
  onSubmit,
  onCancel,
  onCreateContext,
  onNewContextNameChange,
  contextNameTakenOnServer = null,
  addContextDisabled = false,
  submitDisabled = false,
  resolveContextId = unchangedContextId,
  inheritedContextId = null,
  inheritedDueDate = null,
  isInheritedDueDateUnknown = false,
}: TaskCreationFormProps) {
  const [title, setTitle] = useState("");
  const [titleError, setTitleError] = useState(false);
  const [pickedContextId, setPickedContextId] = useState<string | undefined>(undefined);
  const [isCreatingContext, setIsCreatingContext] = useState(false);
  const [newContextName, setNewContextName] = useState("");
  const [duplicateNameOnAdd, setDuplicateNameOnAdd] = useState<string | null>(null);

  const [priority, setPriority] = useState(3);
  const [pickedDueDate, setPickedDueDate] = useState<string | undefined>(undefined);
  const [dueDateError, setDueDateError] = useState(false);
  const [duration, setDuration] = useState(20);
  const [energy, setEnergy] = useState<EnergyLevel>("medium");
  const [location, setLocation] = useState<LocationRequirement>("anywhere");

  const shownDueDate = pickedDueDate ?? inheritedDueDate ?? (isInheritedDueDateUnknown ? "" : getTomorrow());
  // An inherited date isn't saved on the subtask, so it keeps following the project's.
  const ownDueDate = inheritedDueDate ? pickedDueDate : shownDueDate;

  // Resolved on every render: a context may since have been merged into an
  // existing one, or dropped from the list (e.g. after the failure dialog's refresh).
  const findContext = (id: string | null | undefined) =>
    id ? contexts.find((c) => c.id === resolveContextId(id)) : undefined;
  // An inherited context isn't saved on the subtask, so it keeps following the project's.
  const pickedContext = findContext(pickedContextId);
  const selectedContext = pickedContext ?? findContext(inheritedContextId);
  const selectedContextId = selectedContext?.id;
  const takenContext = isContextNameTaken(newContextName, contexts);
  const canAddContext = !addContextDisabled && newContextName.trim() !== "" && !takenContext;

  function handleContextChange(value: string | undefined) {
    setDuplicateNameOnAdd(null);
    if (value === NEW_CONTEXT_VALUE) {
      setIsCreatingContext(true);
    } else {
      setPickedContextId(value);
    }
  }

  function handleNewContextNameChange(name: string) {
    setNewContextName(name);
    onNewContextNameChange?.(name);
  }

  function closeNewContextField() {
    setIsCreatingContext(false);
    setNewContextName("");
  }

  function handleAddContext() {
    if (!canAddContext) return;
    const result = onCreateContext(newContextName);
    switch (result.status) {
      case "created":
        setPickedContextId(result.context.id);
        closeNewContextField();
        break;
      case "duplicate":
        setPickedContextId(result.existing.id);
        setDuplicateNameOnAdd(result.existing.name);
        closeNewContextField();
        break;
      case "not_created":
        // Nothing was sent: the field stays open so the user can try again.
        break;
    }
  }

  function handlePriorityChange(newPriority: number) {
    setPriority(newPriority);
    setDueDateError(false);
  }

  function handleDueDateChange(date: string) {
    setPickedDueDate(date);
    setDueDateError(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const titleMissing = !title.trim();
    const dueDateMissing = requiresDueDate(priority) && !ownDueDate && !inheritedDueDate;
    setTitleError(titleMissing);
    setDueDateError(dueDateMissing);
    if (titleMissing || dueDateMissing) return;
    onSubmit({
      title: title.trim(),
      contextId: pickedContext?.id ?? null,
      priority,
      dueDate: requiresDueDate(priority) && ownDueDate ? ownDueDate : null,
      duration,
      energyRequired: energy,
      location,
    });
  }

  const contextOptions = [
    ...contexts.map((c) => ({ label: c.name, value: c.id })),
    { label: "New context…", value: NEW_CONTEXT_VALUE },
  ];

  const takenName = duplicateNameOnAdd ?? contextNameTakenOnServer;
  const takenNameNowSelected = selectedContext && selectedContext.name === takenName ? takenName : null;

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <TextInput
        label="Title"
        hideLabel
        value={title}
        onChange={(val) => {
          setTitle(val);
          if (titleError) setTitleError(false);
        }}
        placeholder="What needs to be done?"
        error={titleError ? "Title is required" : undefined}
        autoFocus
      />

      <div className={styles.field}>
        <Select
          label="Context"
          options={contextOptions}
          value={selectedContextId}
          onChange={handleContextChange}
          placeholder="No context"
        />
        {isCreatingContext && (
          <div className={styles.newContextRow}>
            <div className={styles.newContextField}>
              <TextInput
                label="Context name"
                hideLabel
                value={newContextName}
                onChange={handleNewContextNameChange}
                onKeyDown={(e) => {
                  if (e.key === "Enter") { e.preventDefault(); handleAddContext(); }
                  if (e.key === "Escape") closeNewContextField();
                }}
                placeholder="Context name"
                error={takenContext ? `"${takenContext.name}" already exists` : undefined}
                autoFocus
              />
            </div>
            <Button size="sm" onClick={handleAddContext} disabled={!canAddContext}>
              Add
            </Button>
            <Button variant="secondary" size="sm" onClick={closeNewContextField}>
              Cancel
            </Button>
          </div>
        )}
        {takenNameNowSelected && (
          <InlineMessage status="info">"{takenNameNowSelected}" already exists</InlineMessage>
        )}
      </div>

      <PriorityPicker
        label="Priority"
        value={priority}
        onChange={handlePriorityChange}
        dueDate={shownDueDate}
        onDueDateChange={handleDueDateChange}
        dueDateError={dueDateError ? "Due date is required" : undefined}
      />

      <DurationPicker
        label="Duration"
        value={duration}
        onChange={setDuration}
      />

      <EnergyPicker
        label="Energy"
        value={energy}
        onChange={setEnergy}
      />

      <LocationPicker
        label="Location"
        value={location}
        onChange={setLocation}
      />

      <div className={styles.actions}>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitDisabled}>
          Save task
        </Button>
      </div>
    </form>
  );
}
