'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Calendar,
  Columns3,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { AlertDialog } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import {
  useDeleteTask,
  useTasksList,
  useUpdateTask,
} from '@/hooks/use-tasks';
import { ApiRequestError } from '@/lib/api/client';
import { getLocalTodayYmd } from '@/lib/date-utils';
import {
  SortOrder,
  TASK_STATUS_LABELS,
  TaskItem,
  TaskSortField,
  TaskStatus,
} from '@/types/api';
import { DueDateBadge } from './due-date-badge';
import { TaskFormDialog } from './task-form-dialog';
import { TaskStatusBadge } from './task-status-badge';

const DEFAULT_LIMIT = 10;
const ALLOWED_LIMITS = [10, 20, 50] as const;

function parseStatusParam(value: string | null): TaskStatus | '' {
  if (value === 'TODO' || value === 'IN_PROGRESS' || value === 'COMPLETED') {
    return value;
  }
  return '';
}

function parseSortParam(value: string | null): TaskSortField {
  return value === 'createdAt' ? 'createdAt' : 'dueDate';
}

function parseOrderParam(value: string | null): SortOrder {
  return value === 'desc' ? 'desc' : 'asc';
}

function parseLimitParam(value: string | null): number {
  const num = Number(value);
  return ALLOWED_LIMITS.includes(num as (typeof ALLOWED_LIMITS)[number])
    ? num
    : DEFAULT_LIMIT;
}

function parsePageParam(value: string | null): number {
  const num = Number(value);
  return Number.isInteger(num) && num >= 1 ? num : 1;
}

export function TasksWorkspace() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const initialSearch = searchParams.get('search') ?? '';
  const [page, setPage] = React.useState(() =>
    parsePageParam(searchParams.get('page')),
  );
  const [limit, setLimit] = React.useState(() =>
    parseLimitParam(searchParams.get('limit')),
  );
  const [sort, setSort] = React.useState<TaskSortField>(() =>
    parseSortParam(searchParams.get('sort')),
  );
  const [order, setOrder] = React.useState<SortOrder>(() =>
    parseOrderParam(searchParams.get('order')),
  );
  const [searchInput, setSearchInput] = React.useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = React.useState(
    initialSearch.trim(),
  );
  const [statusFilter, setStatusFilter] = React.useState<TaskStatus | ''>(() =>
    parseStatusParam(searchParams.get('status')),
  );
  const [dueFrom, setDueFrom] = React.useState(
    () => searchParams.get('dueFrom') ?? '',
  );
  const [dueTo, setDueTo] = React.useState(
    () => searchParams.get('dueTo') ?? '',
  );
  const [overdueOnly, setOverdueOnly] = React.useState(
    () => searchParams.get('overdue') === 'true',
  );

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<TaskItem | null>(null);
  const [deletingTask, setDeletingTask] = React.useState<TaskItem | null>(null);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);
  const [pendingStatusTaskId, setPendingStatusTaskId] = React.useState<
    string | null
  >(null);

  const today = React.useMemo(() => getLocalTodayYmd(), []);
  const { showToast } = useToast();

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      const normalized = searchInput.trim();
      setDebouncedSearch((prev) => {
        if (prev !== normalized) {
          setPage(1);
        }
        return normalized;
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  React.useEffect(() => {
    const params = new URLSearchParams();
    if (page > 1) params.set('page', String(page));
    if (limit !== DEFAULT_LIMIT) params.set('limit', String(limit));
    if (sort !== 'dueDate') params.set('sort', sort);
    if (order !== 'asc') params.set('order', order);
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (statusFilter) params.set('status', statusFilter);
    if (dueFrom) params.set('dueFrom', dueFrom);
    if (dueTo) params.set('dueTo', dueTo);
    if (overdueOnly) params.set('overdue', 'true');

    const queryString = params.toString();
    const nextUrl = queryString ? `${pathname}?${queryString}` : pathname;
    router.replace(nextUrl, { scroll: false });
  }, [
    pathname,
    router,
    page,
    limit,
    sort,
    order,
    debouncedSearch,
    statusFilter,
    dueFrom,
    dueTo,
    overdueOnly,
  ]);

  const dateRangeInvalid = Boolean(dueFrom && dueTo && dueFrom > dueTo);

  const tasksQuery = useTasksList({
    page,
    limit,
    sort,
    order,
    search: debouncedSearch || undefined,
    status: statusFilter || undefined,
    dueFrom: !dateRangeInvalid && dueFrom ? dueFrom : undefined,
    dueTo: !dateRangeInvalid && dueTo ? dueTo : undefined,
    overdue: overdueOnly ? true : undefined,
    today: overdueOnly ? today : undefined,
  });

  const updateTaskMutation = useUpdateTask();
  const deleteTaskMutation = useDeleteTask();

  const hasActiveFilters = Boolean(
    debouncedSearch || statusFilter || dueFrom || dueTo || overdueOnly,
  );

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('');
    setDueFrom('');
    setDueTo('');
    setOverdueOnly(false);
    setPage(1);
  };

  const handleOpenCreate = () => {
    setEditingTask(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (task: TaskItem) => {
    setEditingTask(task);
    setFormOpen(true);
  };

  const handleCloseForm = React.useCallback(() => {
    setFormOpen(false);
  }, []);

  const handleStatusChange = async (task: TaskItem, nextStatus: TaskStatus) => {
    if (task.status === nextStatus || pendingStatusTaskId === task.id) {
      return;
    }

    setPendingStatusTaskId(task.id);
    try {
      await updateTaskMutation.mutateAsync({
        id: task.id,
        payload: {
          title: task.title,
          description: task.description,
          status: nextStatus,
          dueDate: task.dueDate,
        },
      });
      showToast('Status updated.', 'success');
    } catch (error: unknown) {
      const msg =
        error instanceof ApiRequestError
          ? error.message
          : 'Unable to update task status.';
      showToast(msg, 'error');
    } finally {
      setPendingStatusTaskId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTask || deleteTaskMutation.isPending) {
      return;
    }

    setDeleteError(null);
    const itemsOnPage = tasksQuery.data?.items.length ?? 0;

    try {
      await deleteTaskMutation.mutateAsync(deletingTask.id);
      setDeletingTask(null);
      showToast('Task deleted.', 'success');
      if (itemsOnPage <= 1 && page > 1) {
        setPage((prev) => Math.max(1, prev - 1));
      }
    } catch (error: unknown) {
      if (error instanceof ApiRequestError && error.statusCode === 404) {
        setDeletingTask(null);
        showToast('Task was already removed.', 'error');
        void tasksQuery.refetch();
      } else {
        setDeleteError(
          error instanceof Error
            ? error.message
            : 'Unable to delete task. Please try again.',
        );
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text)] sm:text-[28px]">
            My Tasks
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Create, filter, and track your personal tasks.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/board"
            className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-md)] border border-[var(--input-border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)]"
          >
            <Columns3 className="h-4 w-4" aria-hidden="true" />
            Board View
          </Link>
          <Button onClick={handleOpenCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New task
          </Button>
        </div>
      </div>

      {/* Search, filter & sort controls */}
      <div className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-sm)] sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="sm:col-span-2">
            <label
              htmlFor="tasks-search"
              className="mb-1 block text-xs font-medium text-[var(--muted)]"
            >
              Search
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
                aria-hidden="true"
              />
              <Input
                id="tasks-search"
                type="search"
                placeholder="Search title or description..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tasks-status-filter"
              className="mb-1 block text-xs font-medium text-[var(--muted)]"
            >
              Status
            </label>
            <Select
              id="tasks-status-filter"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as TaskStatus | '');
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              <option value="TODO">To Do</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
            </Select>
          </div>

          <div>
            <label
              htmlFor="tasks-due-from"
              className="mb-1 block text-xs font-medium text-[var(--muted)]"
            >
              Due from
            </label>
            <Input
              id="tasks-due-from"
              type="date"
              value={dueFrom}
              onChange={(e) => {
                setDueFrom(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div>
            <label
              htmlFor="tasks-due-to"
              className="mb-1 block text-xs font-medium text-[var(--muted)]"
            >
              Due to
            </label>
            <Input
              id="tasks-due-to"
              type="date"
              value={dueTo}
              onChange={(e) => {
                setDueTo(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="flex items-end">
            <label className="inline-flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)]">
              <input
                type="checkbox"
                checked={overdueOnly}
                onChange={(e) => {
                  setOverdueOnly(e.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 accent-[var(--primary)]"
              />
              <span>Overdue only</span>
            </label>
          </div>
        </div>

        {dateRangeInvalid && (
          <p className="text-xs text-[var(--danger)]" role="alert">
            &ldquo;Due from&rdquo; date must be on or before &ldquo;Due to&rdquo; date.
          </p>
        )}

        <div className="flex flex-wrap items-end justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[140px]">
              <label
                htmlFor="tasks-sort"
                className="mb-1 block text-xs font-medium text-[var(--muted)]"
              >
                Sort by
              </label>
              <Select
                id="tasks-sort"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as TaskSortField);
                  setPage(1);
                }}
              >
                <option value="dueDate">Due date</option>
                <option value="createdAt">Created date</option>
              </Select>
            </div>

            <div className="min-w-[140px]">
              <label
                htmlFor="tasks-order"
                className="mb-1 block text-xs font-medium text-[var(--muted)]"
              >
                Order
              </label>
              <Select
                id="tasks-order"
                value={order}
                onChange={(e) => {
                  setOrder(e.target.value as SortOrder);
                  setPage(1);
                }}
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
              </Select>
            </div>

            <div className="min-w-[120px]">
              <label
                htmlFor="tasks-limit"
                className="mb-1 block text-xs font-medium text-[var(--muted)]"
              >
                Per page
              </label>
              <Select
                id="tasks-limit"
                value={String(limit)}
                onChange={(e) => {
                  setLimit(parseLimitParam(e.target.value));
                  setPage(1);
                }}
              >
                <option value="10">10</option>
                <option value="20">20</option>
                <option value="50">50</option>
              </Select>
            </div>
          </div>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClearFilters}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear filters
            </Button>
          )}
        </div>

        {hasActiveFilters && (
          <div
            className="flex flex-wrap items-center gap-2 text-xs"
            aria-label="Active filters"
          >
            {debouncedSearch && (
              <span className="rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-0.5 text-[var(--text)]">
                Search: &ldquo;{debouncedSearch}&rdquo;
              </span>
            )}
            {statusFilter && (
              <span className="rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-0.5 text-[var(--text)]">
                Status: {TASK_STATUS_LABELS[statusFilter]}
              </span>
            )}
            {dueFrom && (
              <span className="rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-0.5 text-[var(--text)]">
                From: {dueFrom}
              </span>
            )}
            {dueTo && (
              <span className="rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-0.5 text-[var(--text)]">
                To: {dueTo}
              </span>
            )}
            {overdueOnly && (
              <span className="rounded-full border border-[var(--danger-border)] bg-[var(--danger-bg)] px-2.5 py-0.5 text-[var(--danger)]">
                Overdue only
              </span>
            )}
          </div>
        )}
      </div>

      {/* Content states */}
      {tasksQuery.isPending ? (
        <div className="space-y-3" aria-label="Loading tasks">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : tasksQuery.isError ? (
        <ErrorState
          title="Could not load tasks"
          message={tasksQuery.error.message}
          onRetry={() => void tasksQuery.refetch()}
        />
      ) : tasksQuery.data.items.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            title="No matching tasks"
            description="No tasks match your current search or filter criteria."
            action={
              <Button variant="outline" onClick={handleClearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            title="No tasks yet"
            description="Create your first task to start tracking what needs to get done."
            action={
              <Button onClick={handleOpenCreate}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                New task
              </Button>
            }
          />
        )
      ) : (
        <>
          {/* Desktop table */}
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-muted)] text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
                  <tr>
                    <th className="px-4 py-3">Task</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Due date</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {tasksQuery.data.items.map((task) => {
                    const isStatusBusy = pendingStatusTaskId === task.id;
                    return (
                      <tr key={task.id} className="align-top">
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-[var(--text)]">
                            {task.title}
                          </p>
                          {task.description && (
                            <p className="mt-1 line-clamp-2 max-w-md text-xs text-[var(--muted)]">
                              {task.description}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-col gap-1.5">
                            <TaskStatusBadge status={task.status} />
                            <Select
                              aria-label={`Change status for ${task.title}`}
                              value={task.status}
                              disabled={isStatusBusy}
                              onChange={(e) =>
                                void handleStatusChange(
                                  task,
                                  e.target.value as TaskStatus,
                                )
                              }
                              className="min-h-8 w-36 py-1 text-xs"
                            >
                              <option value="TODO">To Do</option>
                              <option value="IN_PROGRESS">In Progress</option>
                              <option value="COMPLETED">Completed</option>
                            </Select>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-[var(--muted)]">
                          <div className="flex flex-col items-start gap-1">
                            <span>{task.dueDate}</span>
                            <DueDateBadge
                              dueDate={task.dueDate}
                              status={task.status}
                              todayYmd={today}
                            />
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenEdit(task)}
                              aria-label={`Edit ${task.title}`}
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              Edit
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setDeleteError(null);
                                setDeletingTask(task);
                              }}
                              aria-label={`Delete ${task.title}`}
                            >
                              <Trash2
                                className="h-3.5 w-3.5 text-[var(--danger)]"
                                aria-hidden="true"
                              />
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {tasksQuery.data.items.map((task) => {
              const isStatusBusy = pendingStatusTaskId === task.id;
              return (
                <Card key={task.id}>
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-medium text-[var(--text)]">
                        {task.title}
                      </h3>
                      <TaskStatusBadge status={task.status} />
                    </div>

                    {task.description && (
                      <p className="text-sm text-[var(--muted)]">
                        {task.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Due {task.dueDate}</span>
                      <DueDateBadge
                        dueDate={task.dueDate}
                        status={task.status}
                        todayYmd={today}
                      />
                    </div>

                    <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                      <label className="block text-xs font-medium text-[var(--muted)]">
                        Status
                        <Select
                          aria-label={`Change status for ${task.title}`}
                          value={task.status}
                          disabled={isStatusBusy}
                          onChange={(e) =>
                            void handleStatusChange(
                              task,
                              e.target.value as TaskStatus,
                            )
                          }
                          className="mt-1"
                        >
                          <option value="TODO">To Do</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="COMPLETED">Completed</option>
                        </Select>
                      </label>

                      <div className="flex gap-2 pt-1">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => handleOpenEdit(task)}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => {
                            setDeleteError(null);
                            setDeletingTask(task);
                          }}
                        >
                          <Trash2
                            className="h-3.5 w-3.5 text-[var(--danger)]"
                            aria-hidden="true"
                          />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Pagination
            page={tasksQuery.data.page}
            totalPages={tasksQuery.data.totalPages}
            total={tasksQuery.data.total}
            onPageChange={setPage}
            disabled={tasksQuery.isFetching}
          />
        </>
      )}

      {/* Create / Edit modal */}
      {formOpen && (
        <TaskFormDialog
          key={editingTask?.id ?? 'new'}
          open={formOpen}
          onClose={handleCloseForm}
          task={editingTask}
        />
      )}

      {/* Delete confirmation */}
      <AlertDialog
        open={Boolean(deletingTask)}
        onCancel={() => {
          setDeleteError(null);
          setDeletingTask(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
        title="Delete task"
        description={
          deletingTask
            ? `Are you sure you want to permanently delete "${deletingTask.title}"?`
            : ''
        }
        confirmLabel="Delete task"
        cancelLabel="Cancel"
        isLoading={deleteTaskMutation.isPending}
        errorMessage={deleteError}
      />
    </div>
  );
}
