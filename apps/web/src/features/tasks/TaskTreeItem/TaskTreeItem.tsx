import { useState } from "react";
import type { ContextItem } from "../../../types/context";
import type { Task } from "../../../types/task";
import { getDescendants } from "../getDescendants";
import { TaskCard, type TaskAction } from "../../../entity/TaskCard/TaskCard";
import { TASK_ACTIONS } from "../../../entity/TaskCard/taskActions";
import { ActionButton } from "../../../components/ActionButton/ActionButton";
import { Icon } from "../../../components/Icon/Icon";
import { CheckCircle } from "../../../assets/icons/CheckCircle";
import styles from "./TaskTreeItem.module.css";

export interface TaskTreeItemProps {
  task: Task;
  contexts?: ContextItem[];
  depth: number;
  allTasks: Task[];
  defaultExpanded?: boolean;
  onDelete?: (task: Task) => void;
}

const LEAF_ACTIONS: TaskAction[] = [TASK_ACTIONS.delete];

export function TaskTreeItem({ task, contexts, depth, allTasks, defaultExpanded = false, onDelete }: TaskTreeItemProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const children = allTasks.filter((t) => t.parentId === task.id);
  const isLeaf = children.length === 0;

  if (isLeaf) {
    return (
      <div
        className={styles.leaf}
        style={{ paddingLeft: `calc(${depth} * 24px + var(--space-2))` }}
      >
        <TaskCard
          task={task}
          contexts={contexts}
          flavor="outlined"
          actions={LEAF_ACTIONS}
          onAction={(actionId) => { if (actionId === "delete") onDelete?.(task); }}
        />
      </div>
    );
  }

  const descendants = getDescendants(task.id, allTasks);
  const totalMinutes = descendants.reduce((sum, t) => sum + (t.duration ?? 0), 0);
  const completedMinutes = descendants
    .filter((t) => t.status === "completed")
    .reduce((sum, t) => sum + (t.duration ?? 0), 0);
  const completed = task.status === "completed";

  return (
    <div className={styles.item}>
      <div
        className={styles.rowWrapper}
        style={{ paddingLeft: `calc(${depth} * 24px + var(--space-2))` }}
      >
        <div
          className={`${styles.row} ${completed ? styles.rowCompleted : ""}`}
          onClick={() => setExpanded((v) => !v)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setExpanded((v) => !v); }}
        >
          <span className={styles.indicator}>{expanded ? "▾" : "▸"}</span>
          {completed && <Icon asset={CheckCircle} label="Completed" size={18} />}
          <span className={styles.title}>{task.title}</span>
          <span className={styles.progress}>{completedMinutes} / {totalMinutes} min</span>
          {!completed && (
            <ActionButton
              iconAsset={TASK_ACTIONS.delete.iconAsset}
              label={TASK_ACTIONS.delete.label}
              color={TASK_ACTIONS.delete.color}
              onClick={() => onDelete?.(task)}
            />
          )}
        </div>
      </div>
      {expanded && children.map((child) => (
        <TaskTreeItem
          key={child.id}
          task={child}
          contexts={contexts}
          depth={depth + 1}
          allTasks={allTasks}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
