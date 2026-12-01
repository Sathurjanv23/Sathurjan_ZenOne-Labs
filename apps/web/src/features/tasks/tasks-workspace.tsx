'use client';

import * as React from 'react';
import { Calendar, Pencil, Plus, Trash2 } from 'lucide-react';
import { AlertDialog } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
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
import {
  SortOrder,
  TaskItem,
  TaskSortField,
  TaskStatus,
} from '@/types/api';
import { TaskFormDialog } from './task-form-dialog';
import { TaskStatusBadge } from './task-status-badge';

const DEFAULT_LIMIT = 10;

export function TasksWorkspace() {
  const [page, setPage] = React.useState(1);
  const [sort, setSort] = React.useState<TaskSortField>('dueDate');
  const [order, setOrder] = React.useState<SortOrder>('asc');

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<TaskItem | null>(null);
  const [deletingTask, setDeletingTask] = React.useState<TaskItem | null>(null);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);
  const [pendingStatusTaskId, setPendingStatusTaskId] = React.useState<
    string | null
  >(null);

  const { showToast } = useToast();
  const tasksQuery = useTasksList({
    page,
    limit: DEFAULT_LIMIT,
    sort,
    order,
  });
  const updateTaskMutation = useUpdateTask();
  const deleteTaskMutation = useDeleteTask();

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
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
            My Tasks
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Create, update, and track your personal tasks.
          </p>
        </div>
        <Button onClick={handleOpenCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New task
        </Button>
      </div>

      {/* Sort controls */}
      <div className="flex flex-wrap items-end gap-3 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--surface)] p-4">
        <div className="min-w-[150px]">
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

        <div className="min-w-[150px]">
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
                          {task.dueDate}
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
                              <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" aria-hidden="true" />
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

                    <div className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Due {task.dueDate}</span>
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
                          <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" aria-hidden="true" />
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
