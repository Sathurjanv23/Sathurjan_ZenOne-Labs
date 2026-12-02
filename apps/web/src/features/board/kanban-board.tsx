'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { ListTodo, Plus, Search, X } from 'lucide-react';
import { AlertDialog } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import { TaskFormDialog } from '@/features/tasks/task-form-dialog';
import {
  useBoardColumnTasks,
  useDeleteTask,
  useUpdateTask,
} from '@/hooks/use-tasks';
import { ApiRequestError } from '@/lib/api/client';
import { getLocalTodayYmd } from '@/lib/date-utils';
import { TaskItem, TaskStatus } from '@/types/api';
import { KanbanColumn } from './kanban-column';
import { KanbanTaskCard } from './kanban-task-card';

const COLUMNS: { status: TaskStatus; title: string }[] = [
  { status: 'TODO', title: 'To Do' },
  { status: 'IN_PROGRESS', title: 'In Progress' },
  { status: 'COMPLETED', title: 'Completed' },
];

export function KanbanBoard() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const initialSearch = searchParams.get('search') ?? '';
  const [searchInput, setSearchInput] = React.useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = React.useState(
    initialSearch.trim(),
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
  const [mobileTab, setMobileTab] = React.useState<TaskStatus>('TODO');

  const [formOpen, setFormOpen] = React.useState(false);
  const [createStatus, setCreateStatus] = React.useState<TaskStatus>('TODO');
  const [editingTask, setEditingTask] = React.useState<TaskItem | null>(null);
  const [deletingTask, setDeletingTask] = React.useState<TaskItem | null>(null);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);
  const [activeTask, setActiveTask] = React.useState<TaskItem | null>(null);
  const [pendingTaskIds, setPendingTaskIds] = React.useState<
    Record<string, boolean>
  >({});

  const today = React.useMemo(() => getLocalTodayYmd(), []);
  const { showToast } = useToast();

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  React.useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (dueFrom) params.set('dueFrom', dueFrom);
    if (dueTo) params.set('dueTo', dueTo);
    if (overdueOnly) params.set('overdue', 'true');

    const queryString = params.toString();
    const nextUrl = queryString ? `${pathname}?${queryString}` : pathname;
    router.replace(nextUrl, { scroll: false });
  }, [pathname, router, debouncedSearch, dueFrom, dueTo, overdueOnly]);

  const dateRangeInvalid = Boolean(dueFrom && dueTo && dueFrom > dueTo);
  const filters = React.useMemo(
    () => ({
      search: debouncedSearch || undefined,
      dueFrom: !dateRangeInvalid && dueFrom ? dueFrom : undefined,
      dueTo: !dateRangeInvalid && dueTo ? dueTo : undefined,
      overdue: overdueOnly ? true : undefined,
      today: overdueOnly ? today : undefined,
    }),
    [debouncedSearch, dateRangeInvalid, dueFrom, dueTo, overdueOnly, today],
  );

  const todoQuery = useBoardColumnTasks('TODO', filters);
  const inProgressQuery = useBoardColumnTasks('IN_PROGRESS', filters);
  const completedQuery = useBoardColumnTasks('COMPLETED', filters);

  const updateTaskMutation = useUpdateTask();
  const deleteTaskMutation = useDeleteTask();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const hasActiveFilters = Boolean(
    debouncedSearch || dueFrom || dueTo || overdueOnly,
  );

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setDueFrom('');
    setDueTo('');
    setOverdueOnly(false);
  };

  const handleOpenCreate = (status: TaskStatus = 'TODO') => {
    setEditingTask(null);
    setCreateStatus(status);
    setFormOpen(true);
  };

  const handleOpenEdit = (task: TaskItem) => {
    setEditingTask(task);
    setCreateStatus(task.status);
    setFormOpen(true);
  };

  const handleCloseForm = React.useCallback(() => {
    setFormOpen(false);
  }, []);

  const handleMoveTask = async (task: TaskItem, targetStatus: TaskStatus) => {
    if (task.status === targetStatus || pendingTaskIds[task.id]) {
      return;
    }

    setPendingTaskIds((prev) => ({ ...prev, [task.id]: true }));
    try {
      await updateTaskMutation.mutateAsync({
        id: task.id,
        payload: {
          title: task.title,
          description: task.description,
          status: targetStatus,
          dueDate: task.dueDate,
        },
      });
      showToast('Task status updated.', 'success');
    } catch (error: unknown) {
      const msg =
        error instanceof ApiRequestError
          ? error.message
          : 'Unable to move task. Please try again.';
      showToast(msg, 'error');
    } finally {
      setPendingTaskIds((prev) => {
        const next = { ...prev };
        delete next[task.id];
        return next;
      });
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    const task = event.active.data.current?.task as TaskItem | undefined;
    setActiveTask(task ?? null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) {
      return;
    }
    const task = active.data.current?.task as TaskItem | undefined;
    const targetStatus = over.id as TaskStatus;
    if (
      task &&
      (targetStatus === 'TODO' ||
        targetStatus === 'IN_PROGRESS' ||
        targetStatus === 'COMPLETED')
    ) {
      void handleMoveTask(task, targetStatus);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTask || deleteTaskMutation.isPending) {
      return;
    }
    setDeleteError(null);
    try {
      await deleteTaskMutation.mutateAsync(deletingTask.id);
      setDeletingTask(null);
      showToast('Task deleted.', 'success');
    } catch (error: unknown) {
      if (error instanceof ApiRequestError && error.statusCode === 404) {
        setDeletingTask(null);
        showToast('Task was already removed.', 'error');
      } else {
        setDeleteError(
          error instanceof Error
            ? error.message
            : 'Unable to delete task. Please try again.',
        );
      }
    }
  };

  const columnQueries: Record<TaskStatus, typeof todoQuery> = {
    TODO: todoQuery,
    IN_PROGRESS: inProgressQuery,
    COMPLETED: completedQuery,
  };

  const getColumnData = (status: TaskStatus) => {
    const q = columnQueries[status];
    const pages = q.data?.pages ?? [];
    const items = pages.flatMap((p) => p.items);
    const total = pages[0]?.total ?? 0;
    return { q, items, total };
  };

  const tasksListHref = React.useMemo(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (dueFrom) params.set('dueFrom', dueFrom);
    if (dueTo) params.set('dueTo', dueTo);
    if (overdueOnly) params.set('overdue', 'true');
    const qs = params.toString();
    return qs ? `/tasks?${qs}` : '/tasks';
  }, [debouncedSearch, dueFrom, dueTo, overdueOnly]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text)] sm:text-[28px]">
            Kanban Board
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Drag cards across columns or use status controls to track progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={tasksListHref}
            className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-md)] border border-[var(--input-border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)]"
          >
            <ListTodo className="h-4 w-4" aria-hidden="true" />
            List View
          </Link>
          <Button onClick={() => handleOpenCreate('TODO')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New task
          </Button>
        </div>
      </div>

      {/* Filters toolbar */}
      <div className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-sm)] sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="sm:col-span-2">
            <label
              htmlFor="board-search"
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
                id="board-search"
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
              htmlFor="board-due-from"
              className="mb-1 block text-xs font-medium text-[var(--muted)]"
            >
              Due from
            </label>
            <Input
              id="board-due-from"
              type="date"
              value={dueFrom}
              onChange={(e) => setDueFrom(e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="board-due-to"
              className="mb-1 block text-xs font-medium text-[var(--muted)]"
            >
              Due to
            </label>
            <Input
              id="board-due-to"
              type="date"
              value={dueTo}
              onChange={(e) => setDueTo(e.target.value)}
            />
          </div>

          <div className="flex items-end gap-2">
            <label className="inline-flex min-h-11 flex-1 cursor-pointer items-center gap-2 rounded-[var(--radius-md)] border border-[var(--input-border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)]">
              <input
                type="checkbox"
                checked={overdueOnly}
                onChange={(e) => setOverdueOnly(e.target.checked)}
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

        {hasActiveFilters && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
            <span className="text-xs text-[var(--muted)]">
              Showing filtered tasks across all columns
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClearFilters}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear filters
            </Button>
          </div>
        )}
      </div>

      {/* Mobile column tabs */}
      <div
        role="tablist"
        aria-label="Board columns"
        className="grid grid-cols-3 gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-1 md:hidden"
      >
        {COLUMNS.map((col) => {
          const { total } = getColumnData(col.status);
          const selected = mobileTab === col.status;
          return (
            <button
              key={col.status}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setMobileTab(col.status)}
              className={`min-h-10 rounded-[var(--radius-sm)] px-2 py-1.5 text-xs font-semibold transition-colors ${
                selected
                  ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                  : 'text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]'
              }`}
            >
              {col.title} ({total})
            </button>
          );
        })}
      </div>

      {/* Board columns */}
      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveTask(null)}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {COLUMNS.map((col) => {
            const { q, items, total } = getColumnData(col.status);
            const isHiddenOnMobile = mobileTab !== col.status;
            return (
              <div
                key={col.status}
                className={isHiddenOnMobile ? 'hidden md:block' : 'block'}
              >
                <KanbanColumn
                  status={col.status}
                  title={col.title}
                  items={items}
                  total={total}
                  isPending={q.isPending}
                  isError={q.isError}
                  errorMessage={q.error?.message}
                  hasNextPage={Boolean(q.hasNextPage)}
                  isFetchingNextPage={q.isFetchingNextPage}
                  hasActiveFilters={hasActiveFilters}
                  todayYmd={today}
                  pendingTaskIds={pendingTaskIds}
                  onRetry={() => void q.refetch()}
                  onLoadMore={() => void q.fetchNextPage()}
                  onAddTask={handleOpenCreate}
                  onStatusChange={(t, next) => void handleMoveTask(t, next)}
                  onEdit={handleOpenEdit}
                  onDelete={(t) => {
                    setDeleteError(null);
                    setDeletingTask(t);
                  }}
                />
              </div>
            );
          })}
        </div>

        <DragOverlay dropAnimation={null}>
          {activeTask ? (
            <KanbanTaskCard
              task={activeTask}
              todayYmd={today}
              isBusy={false}
              isOverlay
              onStatusChange={() => {}}
              onEdit={() => {}}
              onDelete={() => {}}
            />
          ) : null}
        </DragOverlay>
      </DndContext>

      {formOpen && (
        <TaskFormDialog
          key={editingTask?.id ?? `new-${createStatus}`}
          open={formOpen}
          onClose={handleCloseForm}
          task={editingTask}
          defaultStatus={createStatus}
        />
      )}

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
