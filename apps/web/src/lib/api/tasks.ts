import {
  CreateTaskPayload,
  ListTasksParams,
  PaginatedTasks,
  TaskItem,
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
  return apiFetch<PaginatedTasks>(`/tasks?${search.toString()}`, {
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
