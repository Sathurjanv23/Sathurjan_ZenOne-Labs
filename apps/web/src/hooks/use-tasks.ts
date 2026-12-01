'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiRequestError } from '@/lib/api/client';
import { queryKeys } from '@/lib/api/query-keys';
import {
  createTask,
  deleteTask,
  listTasks,
  updateTask,
} from '@/lib/api/tasks';
import {
  CreateTaskPayload,
  ListTasksParams,
  PaginatedTasks,
  TaskItem,
  UpdateTaskPayload,
} from '@/types/api';

export function useTasksList(params: ListTasksParams) {
  return useQuery<PaginatedTasks, ApiRequestError>({
    queryKey: queryKeys.tasks.list(params),
    queryFn: ({ signal }) => listTasks(params, signal),
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();

  return useMutation<TaskItem, ApiRequestError, CreateTaskPayload>({
    mutationFn: (payload) => createTask(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.tasks.lists(),
      });
    },
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();

  return useMutation<
    TaskItem,
    ApiRequestError,
    { id: string; payload: UpdateTaskPayload }
  >({
    mutationFn: ({ id, payload }) => updateTask(id, payload),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.lists() }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.tasks.detail(variables.id),
        }),
      ]);
    },
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();

  return useMutation<void, ApiRequestError, string>({
    mutationFn: (id) => deleteTask(id),
    onSuccess: async (_data, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.tasks.detail(id) });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.tasks.lists(),
      });
    },
  });
}
