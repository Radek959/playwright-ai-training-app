/** The subset of the API's task model the tests work with (see docs, 1.1). */
export type TaskStatus = "todo" | "in-progress" | "done";
export type TaskPriority = "low" | "medium" | "high";
export type TaskType = "bug" | "feature" | "research";
export type TaskSeverity = "critical" | "major" | "minor";

export type Task = {
  id: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string | null;
  completedAt?: string;
  assigneeId?: string | null;
  taskType?: TaskType | null;
  estimatedHours?: number | null;
  tags: string[];
  dependencies: string[];
  severity?: TaskSeverity | null;
  requiresApproval: boolean;
  approver?: string | null;
};

export type TaskCreateInput = Partial<Omit<Task, "id">> & { title: string };

export type UserRole = "admin" | "editor" | "viewer";

export type User = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
};

export type UserCreateInput = Partial<Omit<User, "id">>;
