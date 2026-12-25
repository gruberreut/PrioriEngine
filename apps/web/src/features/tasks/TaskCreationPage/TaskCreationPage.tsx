import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { TaskCreationForm, type TaskCreationPayload } from "../TaskCreationForm/TaskCreationForm";
import { useContexts, useCreateContext, useResolveContextId } from "../../../data/contexts";
import { useCreateTask, useTask, useTasksCreatedSince } from "../../../data/tasks";
import { ListRow } from "../../../components/ListRow/ListRow";
import { InlineMessage } from "../../../components/InlineMessage/InlineMessage";
import { ownOrInheritedContextId, ownOrInheritedDueDate } from "../../../domain/tasks";
import styles from "./TaskCreationPage.module.css";
import type { ContextItem } from "../../../types/context";
import type { CreateTaskPayload } from "../../../types/task";

const PRIORITY_LABELS: Record<number, string> = {
  1: "Urgent",
  3: "Soon",
  6: "Medium",
  8: "Later",
  10: "Ongoing",
};

function CreatedTaskRow({
  task,
  contextId,
  contexts,
  resolveContextId,
  selected,
  onClick,
}: {
  task: CreateTaskPayload;
  /** The task's own context, or the one it inherits. */
  contextId: string | null;
  contexts: ContextItem[];
  resolveContextId: (id: string) => string;
  selected: boolean;
  onClick: () => void;
}) {
  const shownContextId = contextId ? resolveContextId(contextId) : null;
  const contextName = contexts.find((c) => c.id === shownContextId)?.name;
  const priorityLabel = PRIORITY_LABELS[task.priority] ?? `P${task.priority}`;
  const meta = `${priorityLabel} · ${task.duration} min · ${task.energyRequired}${contextName ? ` · ${contextName}` : ""}`;

  return <ListRow title={task.title} meta={meta} selected={selected} onClick={onClick} />;
}

/** Tomorrow in the user's time zone, as a date input's value (YYYY-MM-DD). */
function getTomorrow(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const month = String(tomorrow.getMonth() + 1).padStart(2, "0");
  const day = String(tomorrow.getDate()).padStart(2, "0");
  return `${tomorrow.getFullYear()}-${month}-${day}`;
}

export function TaskCreationPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlParentId = searchParams.get("parentId") || null;
  const { task: urlParent, isNotFound: urlParentNotFound, loadFailed: urlParentLoadFailed } = useTask(urlParentId);
  const { contexts, isLoaded: contextsLoaded } = useContexts();
  const { createContext, isSending: sendingContext, nameTakenOnServer, reset: clearNameTakenOnServer } = useCreateContext();
  const { createTask, isSending: sendingTask } = useCreateTask();
  const resolveContextId = useResolveContextId();
  const [pageOpenedAt] = useState(() => Date.now());
  const createdTasks = useTasksCreatedSince(pageOpenedAt).toReversed();
  const [formKey, setFormKey] = useState(0);
  const [selectedParentId, setSelectedParentId] = useState<string | null>(urlParentId);

  function handleRowClick(taskId: string) {
    setSelectedParentId((prev) => (prev === taskId ? null : taskId));
  }

  function handleSubmit(payload: TaskCreationPayload) {
    createTask({ parentId: validParentId, ...payload });
    setSelectedParentId(null);
    clearNameTakenOnServer();
    setFormKey((k) => k + 1);
  }

  // A selected task whose create failed has left the list, and can't be a parent.
  const selectedParent = createdTasks.find((t) => t.id === selectedParentId);
  const urlParentSelected = selectedParentId !== null && selectedParentId === urlParentId;
  const validParentId = selectedParent || (urlParentSelected && !urlParentNotFound) ? selectedParentId : null;
  const parentTitle = selectedParent?.title ?? (urlParentSelected ? urlParent?.title : undefined);
  // Until the parent loads, the form can't show the due date an urgent subtask inherits.
  const parentLoading = urlParentSelected && !urlParent && !urlParentNotFound && !urlParentLoadFailed;

  // The value a subtask of `parentId` inherits: the nearest one, going up through
  // the tasks created here to the parent the page was opened with.
  function findInheritedValue(
    parentId: string | null | undefined,
    getOwnValue: (createdTask: CreateTaskPayload) => string | null | undefined,
    urlParentValue: string | null,
  ): string | null {
    if (!parentId) return null;
    if (parentId === urlParentId) return urlParentValue;
    const parent = createdTasks.find((t) => t.id === parentId);
    if (!parent) return null;
    return getOwnValue(parent) ?? findInheritedValue(parent.parentId, getOwnValue, urlParentValue);
  }

  // Due dates are stored as midnight UTC of the chosen day, so the ISO date part is that day.
  const urlParentDueDate = urlParent ? (ownOrInheritedDueDate(urlParent)?.slice(0, 10) ?? null) : null;
  const urlParentContextId = urlParent ? ownOrInheritedContextId(urlParent) : null;
  const findInheritedDueDate = (parentId: string | null | undefined) =>
    findInheritedValue(parentId, (task) => task.dueDate, urlParentDueDate);
  const findInheritedContextId = (parentId: string | null | undefined) =>
    findInheritedValue(parentId, (task) => task.contextId, urlParentContextId);

  function isUnderUrlParent(parentId: string | null | undefined): boolean {
    if (!parentId) return false;
    return parentId === urlParentId || isUnderUrlParent(createdTasks.find((t) => t.id === parentId)?.parentId);
  }

  const inheritedDueDate = findInheritedDueDate(validParentId);
  const isInheritedDueDateUnknown =
    !inheritedDueDate && !urlParent && !urlParentNotFound && isUnderUrlParent(validParentId);

  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>Add tasks</h1>
      {parentTitle && (
        <div className={styles.notice}>
          <InlineMessage status="info">
            Adding as subtask of <strong>{parentTitle}</strong>
          </InlineMessage>
        </div>
      )}
      {urlParentSelected && urlParentNotFound && (
        <div className={styles.notice}>
          <InlineMessage status="error">
            The task you were adding to no longer exists. This one will be saved on its own.
          </InlineMessage>
        </div>
      )}
      {urlParentSelected && urlParentLoadFailed && (
        <div className={styles.notice}>
          <InlineMessage status="error">
            The task you're adding to couldn't be loaded, so the context and due date it passes on aren't shown.
            Pick a context to save this one as its subtask.
          </InlineMessage>
        </div>
      )}
      <TaskCreationForm
        key={formKey}
        contexts={contexts}
        onSubmit={handleSubmit}
        onCancel={() => navigate("/tasks")}
        onCreateContext={createContext}
        onNewContextNameChange={clearNameTakenOnServer}
        contextNameTakenOnServer={nameTakenOnServer}
        addContextDisabled={!contextsLoaded || sendingContext}
        submitDisabled={sendingTask || parentLoading || !contextsLoaded}
        resolveContextId={resolveContextId}
        inheritedContextId={findInheritedContextId(validParentId)}
        inheritedDueDate={inheritedDueDate}
        getProposedDueDate={() => (isInheritedDueDateUnknown ? null : getTomorrow())}
      />
      {createdTasks.length > 0 && (
        <div className={styles.createdList}>
          <h2 className={styles.createdHeading}>
            Added this session · tap to set as parent
          </h2>
          {createdTasks.map((task) => (
            <CreatedTaskRow
              key={task.id}
              task={task}
              contextId={task.contextId ?? findInheritedContextId(task.parentId)}
              contexts={contexts}
              resolveContextId={resolveContextId}
              selected={task.id === selectedParentId}
              onClick={() => handleRowClick(task.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
