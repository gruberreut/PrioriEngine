export type EnergyLevel = "low" | "medium" | "high";

export type LocationRequirement = "home" | "in-person" | "anywhere";

export interface Task {
  id: string;
  title: string;
  duration: number;
  energyRequired: EnergyLevel;
  location: LocationRequirement;
  status: "pending" | "in_progress" | "completed";
  contexts: string[];
  priority: number;
  priorityUpdatedAt: string;
  dueDate: string | null;
  lastSuggestedAt: string | null;
  parentId?: string | null;
  contextId?: string | null;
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
