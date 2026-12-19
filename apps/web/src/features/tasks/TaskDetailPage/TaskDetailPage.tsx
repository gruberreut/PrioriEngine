import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import type { Task } from "../../../types/task";
import { TaskCard, type TaskAction } from "../../../entity/TaskCard/TaskCard";
import { TASK_ACTIONS } from "../../../entity/TaskCard/taskActions";
import { getTasks, updateTask, splitTask } from "../../../services/taskService";
import { useContexts } from "../../../data/contexts";
import { InlineMessage } from "../../../components/InlineMessage/InlineMessage";
import styles from "./TaskDetailPage.module.css";

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "loaded"; task: Task; tasks: Task[] };

interface TaskDetailPageProps {
  taskId?: string;
  initialState?: State;
}

export function TaskDetailPage({ taskId: propTaskId, initialState }: TaskDetailPageProps) {
  const params = useParams<{ id: string }>();
  const id = propTaskId ?? params.id ?? "";
  const navigate = useNavigate();
  const { contexts } = useContexts();
  const [state, setState] = useState<State>(initialState ?? { status: "loading" });
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (initialState) return;
    getTasks()
      .then((tasks) => {
        const task = tasks.find((t) => t.id === id);
        if (!task) {
          setState({ status: "error", message: "Task not found" });
        } else {
          setState({ status: "loaded", task, tasks });
        }
      })
      .catch((err: unknown) =>
        setState({ status: "error", message: err instanceof Error ? err.message : "Unknown error" })
      );
  }, [id, initialState]);

  if (state.status === "loading") {
    return (
      <div className={styles.page}>
        <p className={styles.message}>Loading…</p>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className={styles.page}>
        <InlineMessage status="error">{state.message}</InlineMessage>
      </div>
    );
  }

  const { task, tasks } = state;
  const anyInProgress = tasks.some((t) => t.status === "in_progress");

  async function handleStart() {
    setActionError(null);
    try {
      const { task: updated } = await updateTask(task.id, { status: "in_progress" });
      setState({ status: "loaded", task: updated, tasks: tasks.map((t) => (t.id === updated.id ? updated : t)) });
    } catch {
      setActionError("Failed to start task. Please try again.");
    }
  }

  async function handleSplit() {
    setActionError(null);
    const title = window.prompt("Name the new parent task:");
    if (!title?.trim()) return;
    try {
      const result = await splitTask(task.id, title.trim());
      navigate(`/tasks/${result.parent.id}`);
    } catch {
      setActionError("Failed to split task. Please try again.");
    }
  }

  const actions: TaskAction[] = [
    TASK_ACTIONS.addAnother,
    TASK_ACTIONS.addSubtask,
    TASK_ACTIONS.split,
    { ...TASK_ACTIONS.start, disabled: anyInProgress || task.status === "in_progress" },
  ];

  function handleAction(actionId: string) {
    if (actionId === "add-another") {
      navigate("/tasks/new");
    } else if (actionId === "add-subtask") {
      navigate(`/tasks/new?parentId=${task.id}`);
    } else if (actionId === "split") {
      void handleSplit();
    } else if (actionId === "start") {
      void handleStart();
    }
  }

  return (
    <div className={styles.page}>
      {actionError && <InlineMessage status="error">{actionError}</InlineMessage>}
      <TaskCard
        task={task}
        contexts={contexts}
        flavor="outlined"
        actions={actions}
        showActionLabels
        onAction={handleAction}
      />
    </div>
  );
}
