'use client';

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { ApiRequestError } from '@/lib/api/client';
import { BoardFilterParams, queryKeys } from '@/lib/api/query-keys';
import {
  createTask,
  deleteTask,
  getTaskStats,
  listTasks,
  updateTask,
} from '@/lib/api/tasks';
import {
  CreateTaskPayload,
  ListTasksParams,
  PaginatedTasks,
  TaskItem,
  TaskStats,
  TaskStatus,
  UpdateTaskPayload,
} from '@/types/api';

export function useTasksList(params: ListTasksParams) {
  return useQuery<PaginatedTasks, ApiRequestError>({
    queryKey: queryKeys.tasks.list(params),
    queryFn: ({ signal }) => listTasks(params, signal),
  });
}

export function useBoardColumnTasks(
  status: TaskStatus,
  filters: BoardFilterParams,
) {
  return useInfiniteQuery<PaginatedTasks, ApiRequestError>({
    queryKey: queryKeys.tasks.boardColumn(status, filters),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      listTasks(
        {
          page: Number(pageParam) || 1,
          limit: 20,
          sort: 'dueDate',
          order: 'asc',
          status,
          ...filters,
        },
        signal,
      ),
    getNextPageParam: (lastPage) =>
      lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined,
  });
}

export function useTaskStats(today?: string) {
  return useQuery<TaskStats, ApiRequestError>({
    queryKey: queryKeys.tasks.stats(today),
    queryFn: ({ signal }) => getTaskStats(today, signal),
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();

  return useMutation<TaskItem, ApiRequestError, CreateTaskPayload>({
    mutationFn: (payload) => createTask(payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.lists() }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.tasks.boardColumns(),
        }),
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.statsAll() }),
      ]);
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
          queryKey: queryKeys.tasks.boardColumns(),
        }),
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.statsAll() }),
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
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.lists() }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.tasks.boardColumns(),
        }),
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.statsAll() }),
      ]);
    },
  });
}
