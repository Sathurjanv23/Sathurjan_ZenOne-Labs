'use client';

import * as React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { Calendar, GripVertical, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { DueDateBadge } from '@/features/tasks/due-date-badge';
import { TaskStatusBadge } from '@/features/tasks/task-status-badge';
import { TaskItem, TaskStatus } from '@/types/api';

export interface KanbanTaskCardProps {
  task: TaskItem;
  todayYmd: string;
  isBusy: boolean;
  onStatusChange: (task: TaskItem, nextStatus: TaskStatus) => void;
  onEdit: (task: TaskItem) => void;
  onDelete: (task: TaskItem) => void;
  isOverlay?: boolean;
}

export function KanbanTaskCard({
  task,
  todayYmd,
  isBusy,
  onStatusChange,
  onEdit,
  onDelete,
  isOverlay = false,
}: KanbanTaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: task.id,
      data: { task },
      disabled: isBusy || isOverlay,
    });

  const style: React.CSSProperties | undefined = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;

  return (
    <article
      ref={isOverlay ? undefined : setNodeRef}
      style={style}
      data-testid={`kanban-card-${task.id}`}
      className={`rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-[var(--shadow-sm)] transition-shadow ${
        isDragging ? 'opacity-40' : ''
      } ${isOverlay ? 'shadow-[var(--shadow-md)] ring-2 ring-[var(--primary)]' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 flex-1 text-sm font-semibold text-[var(--text)]">
          {task.title}
        </h3>
        <button
          type="button"
          aria-label={`Drag ${task.title}`}
          disabled={isBusy}
          className="inline-flex h-7 w-7 shrink-0 cursor-grab items-center justify-center rounded-[var(--radius-sm)] text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-50"
          {...(isOverlay ? {} : attributes)}
          {...(isOverlay ? {} : listeners)}
        >
          <GripVertical className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {task.description && (
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--muted)]">
          {task.description}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <TaskStatusBadge status={task.status} />
        <DueDateBadge
          dueDate={task.dueDate}
          status={task.status}
          todayYmd={todayYmd}
        />
      </div>

      <div className="mt-2.5 flex items-center gap-1.5 text-xs text-[var(--muted)]">
        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="tabular-nums">Due {task.dueDate}</span>
      </div>

      <div className="mt-3 space-y-2 border-t border-[var(--border)] pt-3">
        <Select
          aria-label={`Change status for ${task.title}`}
          value={task.status}
          disabled={isBusy}
          onChange={(e) =>
            onStatusChange(task, e.target.value as TaskStatus)
          }
          className="min-h-9 py-1 text-xs"
        >
          <option value="TODO">To Do</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETED">Completed</option>
        </Select>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() => onEdit(task)}
            aria-label={`Edit ${task.title}`}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() => onDelete(task)}
            aria-label={`Delete ${task.title}`}
          >
            <Trash2
              className="h-3.5 w-3.5 text-[var(--danger)]"
              aria-hidden="true"
            />
            Delete
          </Button>
        </div>
      </div>
    </article>
  );
}
