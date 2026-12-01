import {
  CreateTaskPayload,
  ListTasksParams,
  PaginatedTasks,
  TaskItem,
  TaskStats,
  UpdateTaskPayload,
} from '@/types/api';
import { apiFetch } from './client';

export function listTasks(
  params: ListTasksParams,
  signal?: AbortSignal,
): Promise<PaginatedTasks> {
  const search = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
    sort: params.sort,
    order: params.order,
  });
  if (params.search && params.search.trim().length > 0) {
    search.set('search', params.search.trim());
  }
  if (params.status) {
    search.set('status', params.status);
  }
  if (params.dueFrom) {
    search.set('dueFrom', params.dueFrom);
  }
  if (params.dueTo) {
    search.set('dueTo', params.dueTo);
  }
  if (params.overdue !== undefined) {
    search.set('overdue', String(params.overdue));
  }
  if (params.today) {
    search.set('today', params.today);
  }
  return apiFetch<PaginatedTasks>(`/tasks?${search.toString()}`, {
    method: 'GET',
    signal,
  });
}

export function getTaskStats(
  today?: string,
  signal?: AbortSignal,
): Promise<TaskStats> {
  const query = today ? `?today=${encodeURIComponent(today)}` : '';
  return apiFetch<TaskStats>(`/tasks/stats${query}`, {
    method: 'GET',
    signal,
  });
}

export function getTask(id: string, signal?: AbortSignal): Promise<TaskItem> {
  return apiFetch<TaskItem>(`/tasks/${encodeURIComponent(id)}`, {
    method: 'GET',
    signal,
  });
}

export function createTask(payload: CreateTaskPayload): Promise<TaskItem> {
  return apiFetch<TaskItem>('/tasks', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateTask(
  id: string,
  payload: UpdateTaskPayload,
): Promise<TaskItem> {
  return apiFetch<TaskItem>(`/tasks/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteTask(id: string): Promise<void> {
  return apiFetch<void>(`/tasks/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
