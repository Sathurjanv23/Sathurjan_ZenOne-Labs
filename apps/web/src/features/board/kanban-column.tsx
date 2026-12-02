'use client';

import * as React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { CalendarClock, CheckCircle2, Clock, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { TaskItem, TaskStatus } from '@/types/api';
import { KanbanTaskCard } from './kanban-task-card';

export interface KanbanColumnProps {
  status: TaskStatus;
  title: string;
  items: TaskItem[];
  total: number;
  isPending: boolean;
  isError: boolean;
  errorMessage?: string;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  hasActiveFilters: boolean;
  todayYmd: string;
  pendingTaskIds: Record<string, boolean>;
  onRetry: () => void;
  onLoadMore: () => void;
  onAddTask: (status: TaskStatus) => void;
  onStatusChange: (task: TaskItem, nextStatus: TaskStatus) => void;
  onEdit: (task: TaskItem) => void;
  onDelete: (task: TaskItem) => void;
}

const COLUMN_META: Record<
  TaskStatus,
  {
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
    dotClass: string;
    iconClass: string;
  }
> = {
  TODO: {
    icon: Clock,
    dotClass: 'bg-[var(--todo)]',
    iconClass: 'text-[var(--todo)]',
  },
  IN_PROGRESS: {
    icon: CalendarClock,
    dotClass: 'bg-[var(--primary)]',
    iconClass: 'text-[var(--primary)]',
  },
  COMPLETED: {
    icon: CheckCircle2,
    dotClass: 'bg-[var(--success)]',
    iconClass: 'text-[var(--success)]',
  },
};

export function KanbanColumn({
  status,
  title,
  items,
  total,
  isPending,
  isError,
  errorMessage,
  hasNextPage,
  isFetchingNextPage,
  hasActiveFilters,
  todayYmd,
  pendingTaskIds,
  onRetry,
  onLoadMore,
  onAddTask,
  onStatusChange,
  onEdit,
  onDelete,
}: KanbanColumnProps) {
  const { isOver, setNodeRef } = useDroppable({
    id: status,
  });

  const meta = COLUMN_META[status];
  const Icon = meta.icon;

  return (
    <section
      ref={setNodeRef}
      aria-label={`${title} column`}
      data-testid={`kanban-column-${status}`}
      className={`flex min-h-[360px] flex-col rounded-[var(--radius-lg)] border p-3 transition-colors ${
        isOver
          ? 'border-[var(--primary)] bg-[var(--primary-soft)]/50 ring-2 ring-[var(--primary)]'
          : 'border-[var(--border)] bg-[var(--surface-muted)]'
      }`}
    >
      <div className="mb-3 flex items-center justify-between gap-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${meta.dotClass}`}
            aria-hidden="true"
          />
          <Icon className={`h-4 w-4 shrink-0 ${meta.iconClass}`} aria-hidden={true} />
          <h2 className="truncate whitespace-nowrap text-sm font-semibold text-[var(--text)]">
            {title}
          </h2>
          <span
            data-testid={`kanban-count-${status}`}
            className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-xs font-semibold tabular-nums text-[var(--muted)]"
          >
            {total}
          </span>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onAddTask(status)}
          aria-label={`Add task to ${title}`}
          className="min-h-8 shrink-0 px-2 text-xs text-[var(--primary)] hover:bg-[var(--primary-soft)]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add
        </Button>
      </div>

      <div className="flex-1 space-y-2.5 overflow-y-auto pr-0.5">
        {isPending ? (
          <div className="space-y-2.5" aria-label={`Loading ${title} tasks`}>
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
        ) : isError ? (
          <ErrorState
            title={`Could not load ${title}`}
            message={errorMessage ?? 'Unable to load tasks.'}
            onRetry={onRetry}
          />
        ) : items.length === 0 ? (
          <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--border)] bg-[var(--surface)]/70 p-5 text-center">
            <p className="text-xs font-medium text-[var(--text)]">
              {hasActiveFilters
                ? `No matching tasks in ${title}`
                : `No tasks in ${title}`}
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              {hasActiveFilters
                ? 'Adjust or clear your active filters.'
                : 'Add a task or move one into this column.'}
            </p>
          </div>
        ) : (
          items.map((task) => (
            <KanbanTaskCard
              key={task.id}
              task={task}
              todayYmd={todayYmd}
              isBusy={Boolean(pendingTaskIds[task.id])}
              onStatusChange={onStatusChange}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))
        )}
      </div>

      {hasNextPage && (
        <div className="mt-3 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full"
            onClick={onLoadMore}
            isLoading={isFetchingNextPage}
          >
            Load more ({items.length} of {total})
          </Button>
        </div>
      )}
    </section>
  );
}
