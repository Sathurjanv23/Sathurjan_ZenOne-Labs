import { ListAdminUsersParams, ListTasksParams } from '@/types/api';

export const queryKeys = {
  auth: {
    me: () => ['auth', 'me'] as const,
  },
  tasks: {
    all: () => ['tasks'] as const,
    lists: () => ['tasks', 'list'] as const,
    list: (params: ListTasksParams) => ['tasks', 'list', params] as const,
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
