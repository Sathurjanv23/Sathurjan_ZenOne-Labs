import { ListTasksParams } from '@/types/api';

export const queryKeys = {
  auth: {
    me: () => ['auth', 'me'] as const,
  },
  tasks: {
    all: () => ['tasks'] as const,
    lists: () => ['tasks', 'list'] as const,
    list: (params: ListTasksParams) => ['tasks', 'list', params] as const,
    detail: (id: string) => ['tasks', 'detail', id] as const,
  },
};
