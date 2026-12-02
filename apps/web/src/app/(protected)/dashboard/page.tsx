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

  const primaryCards = stats
    ? [
        {
          label: 'Total tasks',
          value: stats.total,
          href: '/tasks',
          icon: ListTodo,
          iconBg: 'bg-[var(--primary-soft)] text-[var(--primary)]',
        },
        {
          label: 'To Do',
          value: stats.todo,
          href: '/tasks?status=TODO',
          icon: Clock,
          iconBg: 'bg-[var(--todo-soft)] text-[var(--todo)]',
        },
        {
          label: 'In Progress',
          value: stats.inProgress,
          href: '/tasks?status=IN_PROGRESS',
          icon: CalendarClock,
          iconBg: 'bg-[var(--primary-soft)] text-[var(--primary)]',
        },
        {
          label: 'Completed',
          value: stats.completed,
          href: '/tasks?status=COMPLETED',
          icon: CheckCircle2,
          iconBg: 'bg-[var(--success-bg)] text-[var(--success)]',
        },
      ]
    : [];

  const secondaryCards = stats
    ? [
        {
          label: 'Overdue',
          value: stats.overdue,
          href: '/tasks?overdue=true',
          icon: AlertTriangle,
          valueClass:
            stats.overdue > 0 ? 'text-[var(--danger)]' : 'text-[var(--text)]',
          iconBg:
            stats.overdue > 0
              ? 'bg-[var(--danger-bg)] text-[var(--danger)]'
              : 'bg-[var(--surface-muted)] text-[var(--muted)]',
        },
        {
          label: 'Due Today',
          value: stats.dueToday,
          href: `/tasks?dueFrom=${today}&dueTo=${today}`,
          icon: CalendarClock,
          valueClass:
            stats.dueToday > 0 ? 'text-[var(--warning)]' : 'text-[var(--text)]',
          iconBg:
            stats.dueToday > 0
              ? 'bg-[var(--warning-bg)] text-[var(--warning)]'
              : 'bg-[var(--surface-muted)] text-[var(--muted)]',
        },
        {
          label: 'Upcoming (7d)',
          value: stats.upcoming,
          href: `/tasks?dueFrom=${tomorrow}&dueTo=${next7Days}`,
          icon: CalendarClock,
          valueClass: 'text-[var(--text)]',
          iconBg: 'bg-[var(--primary-soft)] text-[var(--primary)]',
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text)] sm:text-[28px]">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Overview for{' '}
            <span className="font-medium text-[var(--text)]">{user?.email}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New task
          </Button>
          <Link
            href="/tasks"
            className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-md)] border border-[var(--input-border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)]"
          >
            View all tasks
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Statistics section */}
      {statsQuery.isPending ? (
        <div
          className="space-y-4"
          aria-label="Loading dashboard statistics"
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-[88px] w-full" />
            <Skeleton className="h-[88px] w-full" />
            <Skeleton className="h-[88px] w-full" />
            <Skeleton className="h-[88px] w-full" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-[88px] w-full" />
            <Skeleton className="h-[88px] w-full" />
            <Skeleton className="h-[88px] w-full" />
            <Skeleton className="h-[88px] w-full" />
          </div>
        </div>
      ) : statsQuery.isError ? (
        <ErrorState
          title="Could not load task statistics"
          message={statsQuery.error.message}
          onRetry={() => void statsQuery.refetch()}
        />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {primaryCards.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.label} href={item.href} className="group block">
                  <Card className="h-full transition-colors group-hover:border-[var(--primary)]">
                    <CardContent className="flex items-center justify-between p-5">
                      <div>
                        <p className="text-xs font-medium text-[var(--muted)]">
                          {item.label}
                        </p>
                        <p className="mt-1.5 text-2xl font-bold tabular-nums text-[var(--text)]">
                          {item.value}
                        </p>
                      </div>
                      <span
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] ${item.iconBg}`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {secondaryCards.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.label} href={item.href} className="group block">
                  <Card className="h-full transition-colors group-hover:border-[var(--primary)]">
                    <CardContent className="flex items-center justify-between p-5">
                      <div>
                        <p className="text-xs font-medium text-[var(--muted)]">
                          {item.label}
                        </p>
                        <p
                          className={`mt-1.5 text-2xl font-bold tabular-nums ${item.valueClass}`}
                        >
                          {item.value}
                        </p>
                      </div>
                      <span
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] ${item.iconBg}`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}

            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-[var(--muted)]">
                    Completion rate
                  </p>
                  <p className="text-sm font-bold tabular-nums text-[var(--primary)]">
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
                    className="h-full rounded-full bg-[var(--primary)] transition-all duration-150"
                    style={{ width: `${stats?.completionPercentage ?? 0}%` }}
                  />
                </div>
                <p className="mt-2.5 text-xs tabular-nums text-[var(--muted)]">
                  {stats?.completed ?? 0} of {stats?.total ?? 0} completed
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Upcoming tasks</CardTitle>
          {recentQuery.data && (
            <span className="text-xs font-medium tabular-nums text-[var(--muted)]">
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
            <ul className="divide-y divide-[var(--border)]">
              {recentQuery.data.items.map((task) => (
                <li
                  key={task.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[var(--text)]">
                      {task.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
                      <span className="tabular-nums">Due {task.dueDate}</span>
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
