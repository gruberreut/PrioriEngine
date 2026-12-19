import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { TaskCreationForm, type TaskCreationPayload } from "../TaskCreationForm/TaskCreationForm";
import { useContexts, useCreateContext, useResolveContextId } from "../../../data/contexts";
import { useCreateTask, useTasksCreatedSince } from "../../../data/tasks";
import { ListRow } from "../../../components/ListRow/ListRow";
import { InlineMessage } from "../../../components/InlineMessage/InlineMessage";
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
  const urlParentTitle = searchParams.get("parentTitle");
  const urlParentDueDate = searchParams.get("parentDueDate");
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
  const validParentId = selectedParent || selectedParentId === urlParentId ? selectedParentId : null;
  const parentTitle = selectedParent?.title ?? (selectedParentId === urlParentId ? urlParentTitle : null);

  // The chosen parent's own due date, or the nearest one above it: through the
  // tasks created here, up to the parent the page was opened with.
  function findDueDateToInherit(parentId: string | null | undefined): string | null {
    if (!parentId) return null;
    if (parentId === urlParentId) return urlParentDueDate;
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
      <TaskCreationForm
        key={formKey}
        contexts={contexts}
        onSubmit={handleSubmit}
        onCancel={() => navigate("/tasks")}
        onCreateContext={createContext}
        onNewContextNameChange={clearNameTakenOnServer}
        contextNameTakenOnServer={nameTakenOnServer}
        addContextDisabled={!contextsLoaded || sendingContext}
        submitDisabled={sendingTask}
        resolveContextId={resolveContextId}
        defaultContextId={selectedParent?.contextId}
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
