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
  contexts,
  resolveContextId,
  selected,
  onClick,
}: {
  task: CreateTaskPayload;
  contexts: ContextItem[];
  resolveContextId: (id: string) => string;
  selected: boolean;
  onClick: () => void;
}) {
  const contextId = task.contextId ? resolveContextId(task.contextId) : null;
  const contextName = contexts.find((c) => c.id === contextId)?.name;
  const priorityLabel = PRIORITY_LABELS[task.priority] ?? `P${task.priority}`;
  const meta = `${priorityLabel} · ${task.duration} min · ${task.energyRequired}${contextName ? ` · ${contextName}` : ""}`;

  return <ListRow title={task.title} meta={meta} selected={selected} onClick={onClick} />;
}

export function TaskCreationPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlParentId = searchParams.get("parentId");
  const { task: urlParent, isNotFound: urlParentNotFound } = useTask(urlParentId);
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
  const parentLoading = urlParentSelected && !urlParent && !urlParentNotFound;
  const parentContextId = selectedParent?.contextId ?? (urlParentSelected && urlParent ? ownOrInheritedContextId(urlParent) : null);

  // The chosen parent's own due date, or the nearest one above it: through the
  // tasks created here, up to the parent the page was opened with.
  function findDueDateToInherit(parentId: string | null | undefined): string | null {
    if (!parentId) return null;
    if (parentId === urlParent?.id) {
      // Due dates are stored as midnight UTC of the chosen day, so the ISO date part is that day.
      return ownOrInheritedDueDate(urlParent)?.slice(0, 10) ?? null;
    }
    const parent = createdTasks.find((t) => t.id === parentId);
    return parent?.dueDate ?? findDueDateToInherit(parent?.parentId);
  }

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
      <TaskCreationForm
        key={formKey}
        contexts={contexts}
        onSubmit={handleSubmit}
        onCancel={() => navigate("/tasks")}
        onCreateContext={createContext}
        onNewContextNameChange={clearNameTakenOnServer}
        contextNameTakenOnServer={nameTakenOnServer}
        addContextDisabled={!contextsLoaded || sendingContext}
        submitDisabled={sendingTask || parentLoading}
        resolveContextId={resolveContextId}
        defaultContextId={parentContextId}
        inheritedDueDate={findDueDateToInherit(validParentId)}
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
