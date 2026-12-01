import * as React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/ui/toast';
import * as tasksApi from '@/lib/api/tasks';
import { createTestQueryClient } from '@/test/test-utils';
import { TaskItem } from '@/types/api';
import { TaskFormDialog } from './task-form-dialog';

const taskA: TaskItem = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  title: 'E2E Task Alpha',
  description: 'Original description',
  status: 'IN_PROGRESS',
  dueDate: '2026-12-15',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const taskB: TaskItem = {
  id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  title: 'Second Task Beta',
  description: 'Beta description',
  status: 'TODO',
  dueDate: '2026-12-22',
  createdAt: '2026-12-01T11:00:00.000Z',
  updatedAt: '2026-12-01T11:00:00.000Z',
};

describe('TaskFormDialog lifecycle regression', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('retains typed create values across parent rerenders and clears when reopened', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    const queryClient = createTestQueryClient();

    function Wrapper({
      open,
      tick,
    }: {
      open: boolean;
      tick: number;
    }) {
      return (
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            <div data-tick={tick}>
              {open && <TaskFormDialog open={open} onClose={onClose} />}
            </div>
          </ToastProvider>
        </QueryClientProvider>
      );
    }

    const { rerender } = render(<Wrapper open={true} tick={1} />);

    const titleInput = screen.getByLabelText(/title/i);
    await user.type(titleInput, 'Dirty Create Title');
    expect(titleInput).toHaveValue('Dirty Create Title');

    // Simulate parent rerender (e.g. background query refetch completing)
    rerender(<Wrapper open={true} tick={2} />);
    expect(screen.getByLabelText(/title/i)).toHaveValue('Dirty Create Title');

    // Close and reopen create dialog -> previous values must be cleared
    rerender(<Wrapper open={false} tick={3} />);
    rerender(<Wrapper open={true} tick={4} />);
    expect(screen.getByLabelText(/title/i)).toHaveValue('');
    expect(queryClient).toBeDefined();
  });

  it('retains edited title across parent rerenders, submits full PUT payload, and switches tasks cleanly', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const updateSpy = vi
      .spyOn(tasksApi, 'updateTask')
      .mockResolvedValue({ ...taskA, title: 'E2E Task Updated' });

    const queryClient = createTestQueryClient();

    function EditWrapper({
      task,
      tick,
    }: {
      task: TaskItem;
      tick: number;
    }) {
      return (
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            <div data-tick={tick}>
              <TaskFormDialog key={task.id} open={true} onClose={onClose} task={task} />
            </div>
          </ToastProvider>
        </QueryClientProvider>
      );
    }

    const { rerender } = render(<EditWrapper task={taskA} tick={1} />);

    const dialog = screen.getByRole('dialog');
    const titleInput = within(dialog).getByLabelText(/title/i);
    expect(titleInput).toHaveValue('E2E Task Alpha');

    await user.clear(titleInput);
    await user.type(titleInput, 'E2E Task Updated');
    expect(titleInput).toHaveValue('E2E Task Updated');

    // Parent rerenders with updated tick -> dirty title must NOT be overwritten
    rerender(<EditWrapper task={taskA} tick={2} />);
    expect(within(dialog).getByLabelText(/title/i)).toHaveValue(
      'E2E Task Updated',
    );

    await user.click(
      within(dialog).getByRole('button', { name: /save changes/i }),
    );

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(taskA.id, {
        title: 'E2E Task Updated',
        description: 'Original description',
        status: 'IN_PROGRESS',
        dueDate: '2026-12-15',
      });
    });

    // Switching to taskB initializes taskB's values
    rerender(<EditWrapper task={taskB} tick={3} />);
    expect(screen.getByLabelText(/title/i)).toHaveValue('Second Task Beta');
    expect(screen.getByLabelText(/description/i)).toHaveValue(
      'Beta description',
    );
  });
});
