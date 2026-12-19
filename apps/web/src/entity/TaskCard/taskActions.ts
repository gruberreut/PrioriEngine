import { CheckCircle } from "../../assets/icons/CheckCircle";
import { Moon } from "../../assets/icons/Moon";
import { Pencil } from "../../assets/icons/Pencil";
import { Play } from "../../assets/icons/Play";
import { PlusCircle } from "../../assets/icons/PlusCircle";
import { Scissors } from "../../assets/icons/Scissors";
import { Subtask } from "../../assets/icons/Subtask";
import { Trash } from "../../assets/icons/Trash";
import type { TaskAction } from "./TaskCard";

/** How each action on a task looks, the same on every screen. */
export const TASK_ACTIONS = {
  start: { id: "start", iconAsset: Play, label: "Start", color: "var(--color-action-start)" },
  complete: { id: "complete", iconAsset: CheckCircle, label: "Complete", color: "var(--color-action-complete)" },
  snooze: { id: "snooze", iconAsset: Moon, label: "Snooze", color: "var(--color-action-snooze)" },
  edit: { id: "edit", iconAsset: Pencil, label: "Edit", color: "var(--color-action-edit)" },
  addAnother: { id: "add-another", iconAsset: PlusCircle, label: "Add another", color: "var(--color-action-add-another)" },
  addSubtask: { id: "add-subtask", iconAsset: Subtask, label: "Add subtask", color: "var(--color-action-add-subtask)" },
  split: { id: "split", iconAsset: Scissors, label: "Split", color: "var(--color-action-split)" },
  delete: { id: "delete", iconAsset: Trash, label: "Delete", color: "var(--color-action-delete)" },
} satisfies Record<string, TaskAction>;
