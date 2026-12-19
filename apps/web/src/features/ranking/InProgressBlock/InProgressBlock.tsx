import type { ContextItem } from "../../../types/context";
import type { Task } from "../../../types/task";
import { TaskCard, type TaskAction } from "../../../entity/TaskCard/TaskCard";
import { TASK_ACTIONS } from "../../../entity/TaskCard/taskActions";
import { Card } from "../../../components/Card/Card";
import styles from "./InProgressBlock.module.css";

const ACTIONS: TaskAction[] = [TASK_ACTIONS.complete, TASK_ACTIONS.snooze, TASK_ACTIONS.delete];

export interface InProgressBlockProps {
  task: Task;
  contexts?: ContextItem[];
  onAction?: (actionId: string) => void;
}

export function InProgressBlock({ task, contexts, onAction }: InProgressBlockProps) {
  return (
    <Card>
      <TaskCard task={{ ...task, status: "in_progress" }} contexts={contexts} flavor="flat" actions={ACTIONS} onAction={onAction} />
      <div className={styles.prompt}>
        Finish this task or mark it complete to get new suggestions.
      </div>
    </Card>
  );
}
