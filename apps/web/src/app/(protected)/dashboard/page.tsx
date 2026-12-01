'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { TaskFormDialog } from '@/features/tasks/task-form-dialog';
import { TaskStatusBadge } from '@/features/tasks/task-status-badge';
import { useSession } from '@/hooks/use-auth';
import { useTasksList } from '@/hooks/use-tasks';

export default function DashboardPage() {
  const { user } = useSession();
  const [createOpen, setCreateOpen] = React.useState(false);
  const handleCloseCreate = React.useCallback(() => setCreateOpen(false), []);

  const recentQuery = useTasksList({
    page: 1,
    limit: 5,
    sort: 'dueDate',
    order: 'asc',
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Signed in as <span className="font-medium text-[var(--text)]">{user?.email}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New task
          </Button>
          <Link
            href="/tasks"
            className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-muted)]"
          >
            View all tasks
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Upcoming tasks</CardTitle>
          {recentQuery.data && (
            <span className="text-xs text-[var(--muted)]">
              {recentQuery.data.total} total
            </span>
          )}
        </CardHeader>
        <CardContent>
          {recentQuery.isPending ? (
            <div className="space-y-2.5">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : recentQuery.isError ? (
            <ErrorState
              message={recentQuery.error.message}
              onRetry={() => void recentQuery.refetch()}
            />
          ) : recentQuery.data.items.length === 0 ? (
            <EmptyState
              title="No tasks scheduled"
              description="Create a task to organize your upcoming work."
              action={
                <Button onClick={() => setCreateOpen(true)}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  New task
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {recentQuery.data.items.map((task) => (
                <li
                  key={task.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[var(--text)]">
                      {task.title}
                    </p>
                    <p className="text-xs text-[var(--muted)]">
                      Due {task.dueDate}
                    </p>
                  </div>
                  <TaskStatusBadge status={task.status} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {createOpen && (
        <TaskFormDialog open={createOpen} onClose={handleCloseCreate} />
      )}
    </div>
  );
}
