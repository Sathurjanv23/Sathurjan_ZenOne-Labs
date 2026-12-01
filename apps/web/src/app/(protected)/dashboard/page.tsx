'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  ListTodo,
  Plus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { DueDateBadge } from '@/features/tasks/due-date-badge';
import { TaskFormDialog } from '@/features/tasks/task-form-dialog';
import { TaskStatusBadge } from '@/features/tasks/task-status-badge';
import { useSession } from '@/hooks/use-auth';
import { useTaskStats, useTasksList } from '@/hooks/use-tasks';
import { addDaysToYmd, getLocalTodayYmd } from '@/lib/date-utils';

export default function DashboardPage() {
  const { user } = useSession();
  const [createOpen, setCreateOpen] = React.useState(false);
  const handleCloseCreate = React.useCallback(() => setCreateOpen(false), []);

  const today = React.useMemo(() => getLocalTodayYmd(), []);
  const tomorrow = React.useMemo(() => addDaysToYmd(today, 1), [today]);
  const next7Days = React.useMemo(() => addDaysToYmd(today, 7), [today]);

  const statsQuery = useTaskStats(today);
  const recentQuery = useTasksList({
    page: 1,
    limit: 5,
    sort: 'dueDate',
    order: 'asc',
  });

  const stats = statsQuery.data;

  const statCards = stats
    ? [
        {
          label: 'Total tasks',
          value: stats.total,
          href: '/tasks',
          icon: ListTodo,
        },
        {
          label: 'To Do',
          value: stats.todo,
          href: '/tasks?status=TODO',
          icon: Clock,
        },
        {
          label: 'In Progress',
          value: stats.inProgress,
          href: '/tasks?status=IN_PROGRESS',
          icon: CalendarClock,
        },
        {
          label: 'Completed',
          value: stats.completed,
          href: '/tasks?status=COMPLETED',
          icon: CheckCircle2,
        },
        {
          label: 'Overdue',
          value: stats.overdue,
          href: '/tasks?overdue=true',
          icon: AlertTriangle,
          highlight: stats.overdue > 0 ? 'danger' : undefined,
        },
        {
          label: 'Due Today',
          value: stats.dueToday,
          href: `/tasks?dueFrom=${today}&dueTo=${today}`,
          icon: CalendarClock,
          highlight: stats.dueToday > 0 ? 'warning' : undefined,
        },
        {
          label: 'Upcoming (7d)',
          value: stats.upcoming,
          href: `/tasks?dueFrom=${tomorrow}&dueTo=${next7Days}`,
          icon: CalendarClock,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Signed in as{' '}
            <span className="font-medium text-[var(--text)]">{user?.email}</span>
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

      {/* Statistics section */}
      {statsQuery.isPending ? (
        <div
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          aria-label="Loading dashboard statistics"
        >
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : statsQuery.isError ? (
        <ErrorState
          title="Could not load task statistics"
          message={statsQuery.error.message}
          onRetry={() => void statsQuery.refetch()}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statCards.map((item) => {
              const Icon = item.icon;
              const valueClass =
                item.highlight === 'danger'
                  ? 'text-[var(--danger)]'
                  : item.highlight === 'warning'
                    ? 'text-[var(--warning)]'
                    : 'text-[var(--text)]';
              return (
                <Link key={item.label} href={item.href} className="group block">
                  <Card className="h-full transition-colors group-hover:border-[var(--primary)]">
                    <CardContent className="flex items-center justify-between p-4">
                      <div>
                        <p className="text-xs font-medium text-[var(--muted)]">
                          {item.label}
                        </p>
                        <p className={`mt-1 text-2xl font-semibold ${valueClass}`}>
                          {item.value}
                        </p>
                      </div>
                      <Icon
                        className="h-5 w-5 text-[var(--muted)] group-hover:text-[var(--primary)]"
                        aria-hidden="true"
                      />
                    </CardContent>
                  </Card>
                </Link>
              );
            })}

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-[var(--muted)]">
                    Completion rate
                  </p>
                  <p className="text-sm font-semibold text-[var(--text)]">
                    {stats?.completionPercentage ?? 0}%
                  </p>
                </div>
                <div
                  className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]"
                  role="progressbar"
                  aria-label="Task completion percentage"
                  aria-valuenow={stats?.completionPercentage ?? 0}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded-full bg-[var(--primary)] transition-all"
                    style={{ width: `${stats?.completionPercentage ?? 0}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-[var(--muted)]">
                  {stats?.completed ?? 0} of {stats?.total ?? 0} completed
                </p>
              </CardContent>
            </Card>
          </div>
        </>
      )}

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
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
                      <span>Due {task.dueDate}</span>
                      <DueDateBadge
                        dueDate={task.dueDate}
                        status={task.status}
                        todayYmd={today}
                      />
                    </div>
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
