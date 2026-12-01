'use client';

import { useQuery } from '@tanstack/react-query';
import { getAdminStats, listAdminUsers } from '@/lib/api/admin';
import { ApiRequestError } from '@/lib/api/client';
import { queryKeys } from '@/lib/api/query-keys';
import {
  AdminStats,
  ListAdminUsersParams,
  PaginatedAdminUsers,
} from '@/types/api';

export function useAdminStats(enabled = true) {
  return useQuery<AdminStats, ApiRequestError>({
    queryKey: queryKeys.admin.stats(),
    queryFn: ({ signal }) => getAdminStats(signal),
    enabled,
  });
}

export function useAdminUsers(params: ListAdminUsersParams, enabled = true) {
  return useQuery<PaginatedAdminUsers, ApiRequestError>({
    queryKey: queryKeys.admin.users(params),
    queryFn: ({ signal }) => listAdminUsers(params, signal),
    enabled,
  });
}
