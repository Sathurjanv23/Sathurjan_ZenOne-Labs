'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { useCreateTask, useUpdateTask } from '@/hooks/use-tasks';
import { ApiRequestError } from '@/lib/api/client';
import { TaskFormValues, taskFormSchema } from '@/lib/validation/schemas';
import { TaskItem } from '@/types/api';

function getLocalTodayYmd(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export interface TaskFormDialogProps {
  open: boolean;
  onClose: () => void;
  task?: TaskItem | null;
}

export function TaskFormDialog({ open, onClose, task }: TaskFormDialogProps) {
  const isEditing = Boolean(task);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const { showToast } = useToast();
  const createMutation = useCreateTask();
  const updateMutation = useUpdateTask();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: task?.title ?? '',
      description: task?.description ?? '',
      status: task?.status ?? 'TODO',
      dueDate: task?.dueDate ?? getLocalTodayYmd(),
    },
  });

  const taskId = task?.id ?? null;
  const taskRef = React.useRef(task);
  taskRef.current = task;

  React.useEffect(() => {
    if (open) {
      const current = taskRef.current;
      setServerError(null);
      reset({
        title: current?.title ?? '',
        description: current?.description ?? '',
        status: current?.status ?? 'TODO',
        dueDate: current?.dueDate ?? getLocalTodayYmd(),
      });
    }
  }, [open, taskId, reset]);

  const pending =
    isSubmitting || createMutation.isPending || updateMutation.isPending;

  const onSubmit = async (values: TaskFormValues) => {
    setServerError(null);
    try {
      if (task) {
        await updateMutation.mutateAsync({
          id: task.id,
          payload: {
            title: values.title,
            description: values.description,
            status: values.status,
            dueDate: values.dueDate,
          },
        });
        showToast('Task updated.', 'success');
      } else {
        await createMutation.mutateAsync({
          title: values.title,
          description: values.description,
          status: values.status,
          dueDate: values.dueDate,
        });
        showToast('Task created.', 'success');
      }
      onClose();
    } catch (error: unknown) {
      if (error instanceof ApiRequestError) {
        if (error.statusCode === 404) {
          setServerError('This task no longer exists.');
        } else {
          setServerError(error.message);
        }
      } else {
        setServerError('Unable to save task. Please try again.');
      }
    }
  };

  const handleDialogClose = React.useCallback(() => {
    if (!pending) {
      onClose();
    }
  }, [pending, onClose]);

  return (
    <Dialog
      open={open}
      onClose={handleDialogClose}
      title={isEditing ? 'Edit task' : 'New task'}
      description={
        isEditing
          ? 'Update the task details below.'
          : 'Add a personal task with a due date.'
      }
    >
      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-[var(--radius-md)] border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-sm text-[var(--danger)]"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="task-title"
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Title
          </label>
          <Input
            id="task-title"
            type="text"
            maxLength={120}
            hasError={Boolean(errors.title)}
            aria-describedby={errors.title ? 'task-title-error' : undefined}
            {...register('title')}
          />
          {errors.title && (
            <p
              id="task-title-error"
              className="mt-1 text-xs text-[var(--danger)]"
            >
              {errors.title.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="task-description"
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Description
          </label>
          <Textarea
            id="task-description"
            rows={3}
            maxLength={2000}
            hasError={Boolean(errors.description)}
            aria-describedby={
              errors.description ? 'task-description-error' : undefined
            }
            {...register('description')}
          />
          {errors.description && (
            <p
              id="task-description-error"
              className="mt-1 text-xs text-[var(--danger)]"
            >
              {errors.description.message}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="task-status"
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Status
            </label>
            <Select
              id="task-status"
              hasError={Boolean(errors.status)}
              {...register('status')}
            >
              <option value="TODO">To Do</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
            </Select>
          </div>

          <div>
            <label
              htmlFor="task-due-date"
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Due date
            </label>
            <Input
              id="task-due-date"
              type="date"
              aria-label="Due date"
              hasError={Boolean(errors.dueDate)}
              aria-describedby={
                errors.dueDate ? 'task-due-date-error' : undefined
              }
              {...register('dueDate')}
            />
            {errors.dueDate && (
              <p
                id="task-due-date-error"
                className="mt-1 text-xs text-[var(--danger)]"
              >
                {errors.dueDate.message}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-3 border-t border-[var(--border-subtle)] pt-4">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={pending}
          >
            Cancel
          </Button>
          <Button type="submit" isLoading={pending}>
            {isEditing ? 'Save changes' : 'Create task'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
