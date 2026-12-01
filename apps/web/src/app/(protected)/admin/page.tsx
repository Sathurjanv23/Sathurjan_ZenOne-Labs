'use client';

import * as React from 'react';
import Link from 'next/link';
import { Search, ShieldAlert, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { useAdminStats, useAdminUsers } from '@/hooks/use-admin';
import { useSession } from '@/hooks/use-auth';

export default function AdminPage() {
  const { user, status } = useSession();
  const isAdmin = status === 'authenticated' && user?.role === 'ADMIN';

  const [page, setPage] = React.useState(1);
  const [searchInput, setSearchInput] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const statsQuery = useAdminStats(isAdmin);
  const usersQuery = useAdminUsers(
    {
      page,
      limit: 10,
      search: debouncedSearch || undefined,
    },
    isAdmin,
  );

  if (status === 'authenticated' && !isAdmin) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center py-12 text-center">
          <ShieldAlert
            className="h-10 w-10 text-[var(--danger)]"
            aria-hidden="true"
          />
          <h1 className="mt-4 text-xl font-semibold text-[var(--text)]">
            Access Denied
          </h1>
          <p className="mt-2 max-w-md text-sm text-[var(--muted)]">
            You do not have administrator permissions to view this page.
          </p>
          <Link
            href="/dashboard"
            className="mt-5 inline-flex min-h-10 items-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-muted)]"
          >
            Back to dashboard
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text)] sm:text-[28px]">
          Admin Overview
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Platform-wide user counts, task volume, and account directory.
        </p>
      </div>

      {statsQuery.isPending ? (
        <div
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          aria-label="Loading admin statistics"
        >
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : statsQuery.isError ? (
        <ErrorState
          title="Could not load admin statistics"
          message={statsQuery.error.message}
          onRetry={() => void statsQuery.refetch()}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-[var(--muted)]">
                Total users
              </p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-[var(--text)]">
                {statsQuery.data.totalUsers}
              </p>
              <p className="mt-1 text-xs tabular-nums text-[var(--muted)]">
                {statsQuery.data.adminCount} admin · {statsQuery.data.userCount}{' '}
                standard
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-[var(--muted)]">
                Total tasks
              </p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-[var(--text)]">
                {statsQuery.data.totalTasks}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-[var(--muted)]">
                Active tasks
              </p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-[var(--text)]">
                {statsQuery.data.todoTasks + statsQuery.data.inProgressTasks}
              </p>
              <p className="mt-1 text-xs tabular-nums text-[var(--muted)]">
                {statsQuery.data.todoTasks} to do ·{' '}
                {statsQuery.data.inProgressTasks} in progress
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-[var(--muted)]">
                Completed tasks
              </p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-[var(--success)]">
                {statsQuery.data.completedTasks}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
            <CardTitle>Users</CardTitle>
          </div>
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
              aria-hidden="true"
            />
            <Input
              type="search"
              aria-label="Search users by email"
              placeholder="Search by email..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardHeader>
        <CardContent>
          {usersQuery.isPending ? (
            <div className="space-y-2.5">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : usersQuery.isError ? (
            <ErrorState
              title="Could not load users"
              message={usersQuery.error.message}
              onRetry={() => void usersQuery.refetch()}
            />
          ) : usersQuery.data.items.length === 0 ? (
            <EmptyState
              title="No users found"
              description="Try adjusting your email search query."
            />
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-muted)] text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
                    <tr>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {usersQuery.data.items.map((account) => (
                      <tr key={account.id}>
                        <td className="px-4 py-3 font-medium text-[var(--text)]">
                          {account.email}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={
                              account.role === 'ADMIN' ? 'info' : 'neutral'
                            }
                          >
                            {account.role}
                          </Badge>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-[var(--muted)]">
                          {account.createdAt.slice(0, 10)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={usersQuery.data.page}
                totalPages={usersQuery.data.totalPages}
                total={usersQuery.data.total}
                onPageChange={setPage}
                disabled={usersQuery.isFetching}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
