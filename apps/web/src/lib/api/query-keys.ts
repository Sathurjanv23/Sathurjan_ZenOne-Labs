import {
  ListAdminUsersParams,
  ListTasksParams,
  TaskStatus,
} from '@/types/api';

export interface BoardFilterParams {
  search?: string;
  dueFrom?: string;
  dueTo?: string;
  overdue?: boolean;
  today?: string;
}

export const queryKeys = {
  auth: {
    me: () => ['auth', 'me'] as const,
  },
  tasks: {
    all: () => ['tasks'] as const,
    lists: () => ['tasks', 'list'] as const,
    list: (params: ListTasksParams) => ['tasks', 'list', params] as const,
    boardColumns: () => ['tasks', 'board'] as const,
    boardColumn: (status: TaskStatus, filters: BoardFilterParams) =>
      ['tasks', 'board', status, filters] as const,
    stats: (today?: string) => ['tasks', 'stats', today ?? 'auto'] as const,
    statsAll: () => ['tasks', 'stats'] as const,
    detail: (id: string) => ['tasks', 'detail', id] as const,
  },
  admin: {
    all: () => ['admin'] as const,
    stats: () => ['admin', 'stats'] as const,
    users: (params: ListAdminUsersParams) => ['admin', 'users', params] as const,
  },
};
