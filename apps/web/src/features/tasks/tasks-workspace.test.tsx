import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiRequestError } from '@/lib/api/client';
import * as tasksApi from '@/lib/api/tasks';
import { renderWithProviders } from '@/test/test-utils';
import { TaskItem } from '@/types/api';
import { TasksWorkspace } from './tasks-workspace';

const mockReplace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: mockReplace }),
  usePathname: () => '/tasks',
  useSearchParams: () => new URLSearchParams(),
}));

const sampleTask: TaskItem = {
  id: '11111111-1111-4111-8111-111111111111',
  title: 'Prepare sprint demo',
  description: 'Review all endpoints',
  status: 'TODO',
  dueDate: '2026-12-10',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

describe('TasksWorkspace', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders empty state and error state with retry', async () => {
    const listSpy = vi.spyOn(tasksApi, 'listTasks');
    listSpy.mockRejectedValueOnce(
      new ApiRequestError(500, {
        statusCode: 500,
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Server error',
        requestId: 'req-4',
      }),
    );

    renderWithProviders(<TasksWorkspace />);
    expect(await screen.findByText(/could not load tasks/i)).toBeInTheDocument();

    listSpy.mockResolvedValueOnce({
      items: [],
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 0,
    });
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByText(/no tasks yet/i)).toBeInTheDocument();
  });

  it('creates a task, updates status with full PUT payload, and cancels/confirms delete', async () => {
    const user = userEvent.setup();
    vi.spyOn(tasksApi, 'listTasks').mockResolvedValue({
      items: [sampleTask],
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
    });
    const updateSpy = vi
      .spyOn(tasksApi, 'updateTask')
      .mockResolvedValue({ ...sampleTask, status: 'COMPLETED' });
    const deleteSpy = vi
      .spyOn(tasksApi, 'deleteTask')
      .mockResolvedValue(undefined);

    renderWithProviders(<TasksWorkspace />);

    expect(
      (await screen.findAllByText('Prepare sprint demo')).length,
    ).toBeGreaterThan(0);

    // Inline status update sends full PUT payload
    const statusSelects = screen.getAllByLabelText(
      /change status for prepare sprint demo/i,
    );
    await user.selectOptions(statusSelects[0], 'COMPLETED');

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(sampleTask.id, {
        title: sampleTask.title,
        description: sampleTask.description,
        status: 'COMPLETED',
        dueDate: sampleTask.dueDate,
      });
    });

    // Delete confirmation: cancel first, then confirm
    const deleteButtons = screen.getAllByRole('button', {
      name: /delete prepare sprint demo/i,
    });
    await user.click(deleteButtons[0]);

    const alertDialog = await screen.findByRole('alertdialog');
    await user.click(
      within(alertDialog).getByRole('button', { name: /cancel/i }),
    );
    expect(deleteSpy).not.toHaveBeenCalled();

    await user.click(deleteButtons[0]);
    const alertDialog2 = await screen.findByRole('alertdialog');
    await user.click(
      within(alertDialog2).getByRole('button', { name: /delete task/i }),
    );

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith(sampleTask.id);
    });
  });

  it('validates task creation form and preserves input on error', async () => {
    const user = userEvent.setup();
    vi.spyOn(tasksApi, 'listTasks').mockResolvedValue({
      items: [],
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 0,
    });
    const createSpy = vi.spyOn(tasksApi, 'createTask').mockRejectedValueOnce(
      new ApiRequestError(500, {
        statusCode: 500,
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to save',
        requestId: 'req-5',
      }),
    );

    renderWithProviders(<TasksWorkspace />);
    const newTaskButtons = await screen.findAllByRole('button', {
      name: /new task/i,
    });
    await user.click(newTaskButtons[0]);

    const dialog = await screen.findByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: /create task/i }),
    );
    expect(await within(dialog).findByText(/title is required/i)).toBeInTheDocument();

    const titleInput = within(dialog).getByLabelText(/title/i);
    await user.type(titleInput, 'My preserved task');
    await user.click(
      within(dialog).getByRole('button', { name: /create task/i }),
    );

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledTimes(1);
    });
    expect(
      await within(dialog).findByText(/failed to save/i, {}, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(titleInput).toHaveValue('My preserved task');
  });

  it('filters by search and status, shows due-date indicators, and clears filters', async () => {
    const user = userEvent.setup();
    const listSpy = vi.spyOn(tasksApi, 'listTasks').mockResolvedValue({
      items: [
        {
          ...sampleTask,
          dueDate: '2020-01-01',
          status: 'TODO',
        },
      ],
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
    });

    renderWithProviders(<TasksWorkspace />);
    expect(
      (await screen.findAllByText('Overdue')).length,
    ).toBeGreaterThanOrEqual(1);

    await user.selectOptions(
      screen.getAllByLabelText(/^status$/i)[0],
      'IN_PROGRESS',
    );
    await waitFor(() => {
      expect(listSpy).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'IN_PROGRESS', page: 1 }),
        expect.anything(),
      );
    });

    await user.type(screen.getByLabelText(/^search$/i), 'sprint');
    await waitFor(() => {
      expect(listSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          search: 'sprint',
          status: 'IN_PROGRESS',
        }),
        expect.anything(),
      );
    });

    await user.click(screen.getByRole('button', { name: /clear filters/i }));
    await waitFor(() => {
      expect(listSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          search: undefined,
          status: undefined,
          page: 1,
        }),
        expect.anything(),
      );
    });
  });
});
