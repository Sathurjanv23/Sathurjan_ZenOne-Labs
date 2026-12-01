import {
  AdminStats,
  ListAdminUsersParams,
  PaginatedAdminUsers,
} from '@/types/api';
import { apiFetch } from './client';

export function getAdminStats(signal?: AbortSignal): Promise<AdminStats> {
  return apiFetch<AdminStats>('/admin/stats', {
    method: 'GET',
    signal,
  });
}

export function listAdminUsers(
  params: ListAdminUsersParams,
  signal?: AbortSignal,
): Promise<PaginatedAdminUsers> {
  const search = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  if (params.search && params.search.trim().length > 0) {
    search.set('search', params.search.trim());
  }
  return apiFetch<PaginatedAdminUsers>(`/admin/users?${search.toString()}`, {
    method: 'GET',
    signal,
  });
}
