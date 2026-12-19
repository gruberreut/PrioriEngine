import type { ComponentType } from "react";
import type { ContextItem } from "../../types/context";
import type { Task } from "../../types/task";
import { ownOrInheritedContextId, ownOrInheritedDueDate } from "../../domain/tasks";
import { ScoreBreakdown, type ScoreBreakdownData } from "../../features/ranking/ScoreBreakdown/ScoreBreakdown";
import { LocationIcon } from "../../features/ranking/LocationIcon/LocationIcon";
import { Icon, type IconAssetProps } from "../../components/Icon/Icon";
import { SpinnerArc } from "../../assets/icons/SpinnerArc";
import { Calendar } from "../../assets/icons/Calendar";
import { CheckCircle } from "../../assets/icons/CheckCircle";
import { Breadcrumbs, type Breadcrumb } from "../../components/Breadcrumbs/Breadcrumbs";
import { ActionButton } from "../../components/ActionButton/ActionButton";
import styles from "./TaskCard.module.css";

export interface TaskAction {
  id: string;
  iconAsset: ComponentType<IconAssetProps>;
  label: string;
  color?: string;
  disabled?: boolean;
}

export interface TaskCardProps {
  task: Task;
  /** The user's contexts, to show the name of the task's own. */
  contexts?: ContextItem[];
  breakdown?: ScoreBreakdownData;
  explain?: boolean;
  flavor?: "flat" | "outlined";
  selected?: boolean;
  actions?: TaskAction[];
  showActionLabels?: boolean;
  onSelect?: () => void;
  onAction?: (actionId: string) => void;
}

/** "1 Mar", or "1 Mar 2028" when it isn't this year. */
function formatDueDate(dueDate: string): string {
  // Due dates are stored as midnight UTC of the chosen day, so they're read in UTC.
  const date = new Date(dueDate);
  const isThisYear = date.getUTCFullYear() === new Date().getFullYear();
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: isThisYear ? undefined : "numeric",
    timeZone: "UTC",
  });
}

export function TaskCard({ task, contexts = [], breakdown, explain = false, flavor = "outlined", selected = false, actions, showActionLabels = false, onSelect, onAction }: TaskCardProps) {
  const inProgress = task.status === "in_progress";
  const completed = task.status === "completed";
  const contextId = ownOrInheritedContextId(task);
  const context = contexts.find((c) => c.id === contextId);
  const breadcrumbs: Breadcrumb[] = [
    ...(context ? [{ id: context.id, title: context.name, emphasized: true }] : []),
    ...(task.ancestors ?? []),
  ];
  const dueDate = ownOrInheritedDueDate(task);
  return (
    <div
      className={`${styles.container} ${flavor === "outlined" ? styles.outlined : styles.flat} ${selected ? styles.selected : ""} ${inProgress || completed ? styles.withStatusIcon : ""} ${completed ? styles.completed : ""}`}
      onClick={onSelect}
      role={onSelect ? "button" : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onKeyDown={onSelect ? (e) => { if (e.key === "Enter" || e.key === " ") onSelect(); } : undefined}
    >
      {inProgress && <Icon asset={SpinnerArc} label="In progress" size={36} />}
      {completed && <Icon asset={CheckCircle} label="Completed" size={36} />}
      <div className={styles.content}>
        {breadcrumbs.length > 0 && (
          <div className={styles.breadcrumbs}>
            <Breadcrumbs breadcrumbs={breadcrumbs} />
          </div>
        )}
        <div className={styles.title}>{task.title}</div>
        <div className={styles.meta}>
          <span>{task.duration} min</span>
          <span className={styles.energy}>{task.energyRequired} energy</span>
          {dueDate && (
            <span className={styles.dueDate}>
              <Icon asset={Calendar} label="Due" size={18} />
              <span>{formatDueDate(dueDate)}</span>
            </span>
          )}
          {task.location && (
            <span className={styles.locationMeta}>
              <LocationIcon location={task.location} size={18} />
            </span>
          )}
        </div>
        {explain && breakdown && <ScoreBreakdown breakdown={breakdown} />}
      </div>
      {!completed && actions && actions.length > 0 && (
        <div className={styles.actions}>
          {actions.map((action) => (
            <ActionButton
              key={action.id}
              iconAsset={action.iconAsset}
              label={action.label}
              color={action.color}
              showLabel={showActionLabels}
              disabled={action.disabled}
              onClick={() => onAction?.(action.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
