export type UserRole = 'USER' | 'ADMIN';

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'COMPLETED';

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
};

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedTasks {
  items: TaskItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export type TaskSortField = 'dueDate' | 'createdAt';
export type SortOrder = 'asc' | 'desc';

export interface ListTasksParams {
  page: number;
  limit: number;
  sort: TaskSortField;
  order: SortOrder;
}

export interface CreateTaskPayload {
  title: string;
  description?: string;
  status?: TaskStatus;
  dueDate: string;
}

export interface UpdateTaskPayload {
  title: string;
  description: string;
  status: TaskStatus;
  dueDate: string;
}
