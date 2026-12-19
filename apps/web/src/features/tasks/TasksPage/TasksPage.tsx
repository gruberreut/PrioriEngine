import { useEffect, useRef, useState } from "react";
import type { Task } from "../../../types/task";
import { getTasks, deleteTask } from "../../../services/taskService";
import { getDescendants } from "../getDescendants";
import { useContexts } from "../../../data/contexts";
import { TaskTreeItem } from "../TaskTreeItem/TaskTreeItem";
import { InlineMessage } from "../../../components/InlineMessage/InlineMessage";
import { ConfirmDialog } from "../../../components/ConfirmDialog/ConfirmDialog";
import styles from "./TasksPage.module.css";

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "loaded"; tasks: Task[] };

interface TasksPageProps {
  initialState?: State;
}

const DELETE_CHILDREN_OPTIONS = [
  { label: "Keep subtasks", value: "reparent" as const, variant: "primary" as const },
  { label: "Delete subtasks too", value: "delete" as const, variant: "secondary" as const },
];

export function TasksPage({ initialState }: TasksPageProps) {
  const { contexts } = useContexts();
  const [state, setState] = useState<State>(initialState ?? { status: "loading" });
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const deletedIdsRef = useRef(new Set<string>());
  const latestRefreshRef = useRef(0);

  function refetch() {
    getTasks()
      .then((tasks) => setState({ status: "loaded", tasks }))
      .catch((err: unknown) => setState({ status: "error", message: err instanceof Error ? err.message : "Unknown error" }));
  }

  // Kept subtasks' own and inherited values changed on the server. The list on
  // screen stays usable, so a failed refresh leaves it as it is.
  function refreshAfterKeepingSubtasks() {
    const refresh = ++latestRefreshRef.current;
    getTasks()
      .then((tasks) => {
        if (refresh !== latestRefreshRef.current) return;
        // The server may still have tasks whose delete is on its way, with
        // subtasks under them that are being kept.
        const isDeleted = (id: string) => deletedIdsRef.current.has(id);
        const remainingTasks = tasks
          .filter((t) => !isDeleted(t.id))
          .map((t) => (t.parentId && isDeleted(t.parentId) ? { ...t, parentId: null } : t));
        setState({ status: "loaded", tasks: remainingTasks });
      })
      .catch(() => {});
  }

  function handleDeleteFailed(ids: string[]) {
    ids.forEach((id) => deletedIdsRef.current.delete(id));
    setDeleteFailed(true);
  }

  useEffect(() => {
    if (initialState) return;
    refetch();
  }, [initialState]);

  function removeLocally(ids: string[]) {
    ids.forEach((id) => deletedIdsRef.current.add(id));
    setState((prev) =>
      prev.status === "loaded"
        ? { ...prev, tasks: prev.tasks.filter((t) => !ids.includes(t.id)) }
        : prev
    );
  }

  function reparentLocally(parentId: string) {
    setState((prev) =>
      prev.status === "loaded"
        ? { ...prev, tasks: prev.tasks.map((t) => (t.parentId === parentId ? { ...t, parentId: null } : t)) }
        : prev
    );
  }

  function handleDelete(task: Task) {
    if (task.hasChildren) {
      setPendingDeleteId(task.id);
      return;
    }
    removeLocally([task.id]);
    deleteTask(task.id).catch(() => handleDeleteFailed([task.id]));
  }

  function handleDeleteChildrenChoice(childAction: string) {
    const taskId = pendingDeleteId;
    setPendingDeleteId(null);
    if (!taskId) return;

    const action = childAction as "delete" | "reparent";
    if (action === "delete") {
      const tasks = state.status === "loaded" ? state.tasks : [];
      const removedIds = [taskId, ...getDescendants(taskId, tasks).map((t) => t.id)];
      removeLocally(removedIds);
      deleteTask(taskId, action).catch(() => handleDeleteFailed(removedIds));
    } else {
      reparentLocally(taskId);
      removeLocally([taskId]);
      deleteTask(taskId, action)
        .then(refreshAfterKeepingSubtasks)
        .catch(() => handleDeleteFailed([taskId]));
    }
  }

  function handleDeleteFailedAck() {
    setDeleteFailed(false);
    refetch();
  }

  if (state.status === "loading") {
    return (
      <div className={styles.page}>
        <p className={styles.message}>Loading tasks…</p>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className={styles.page}>
        <InlineMessage status="error">Could not load tasks: {state.message}</InlineMessage>
      </div>
    );
  }

  const rootTasks = state.tasks.filter((t) => !t.parentId);

  return (
    <div className={styles.page}>
      {rootTasks.map((task) => (
        <TaskTreeItem
          key={task.id}
          task={task}
          contexts={contexts}
          depth={0}
          allTasks={state.tasks}
          onDelete={handleDelete}
        />
      ))}
      <ConfirmDialog
        open={pendingDeleteId !== null}
        title="This task has subtasks"
        description="What should happen to them?"
        options={DELETE_CHILDREN_OPTIONS}
        onSelect={handleDeleteChildrenChoice}
        onCancel={() => setPendingDeleteId(null)}
      />
      <ConfirmDialog
        open={deleteFailed}
        title="Something went wrong"
        description="This task couldn't be deleted. The list will refresh."
        options={[{ label: "OK", value: "ok" }]}
        onSelect={handleDeleteFailedAck}
        onCancel={handleDeleteFailedAck}
      />
    </div>
  );
}
