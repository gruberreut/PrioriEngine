export type EnergyLevel = "low" | "medium" | "high";

export type LocationRequirement = "home" | "in-person" | "anywhere";

export interface Task {
  id: string;
  title: string;
  duration: number;
  energyRequired: EnergyLevel;
  location: LocationRequirement;
  status: "pending" | "in_progress" | "completed";
  priority: number;
  priorityUpdatedAt: string;
  // The task's own due date and context, the only ones ever saved, next to the
  // nearest ancestor's, which are read-only.
  dueDate: string | null;
  inheritedDueDate: string | null;
  contextId: string | null;
  inheritedContextId: string | null;
  lastSuggestedAt: string | null;
  parentId?: string | null;
  createdAt?: string;
  updatedAt?: string;
  ancestors?: { id: string; title: string }[];
  hasChildren?: boolean;
}

// The body of POST /api/tasks. The client generates the id.
export interface CreateTaskPayload {
  id: string;
  parentId?: string | null;
  contextId?: string | null;
  title: string;
  priority: number;
  dueDate?: string | null;
  duration: number;
  energyRequired: EnergyLevel;
  location: LocationRequirement;
}
