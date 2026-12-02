import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiRequestError } from '@/lib/api/client';
import * as tasksApi from '@/lib/api/tasks';
import { renderWithProviders } from '@/test/test-utils';
import { PaginatedTasks, TaskItem } from '@/types/api';
import { KanbanBoard } from './kanban-board';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/board',
  useSearchParams: () => new URLSearchParams(),
}));

const todoTask: TaskItem = {
  id: '11111111-1111-4111-8111-111111111111',
  title: 'Draft architecture doc',
  description: 'Include ER diagram',
  status: 'TODO',
  dueDate: '2026-12-10',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const inProgressTask: TaskItem = {
  id: '22222222-2222-4222-8222-222222222222',
  title: 'Build Kanban UI',
  description: 'Connect to existing PUT endpoint',
  status: 'IN_PROGRESS',
  dueDate: '2026-12-12',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

function emptyPage(): PaginatedTasks {
  return { items: [], page: 1, limit: 20, total: 0, totalPages: 0 };
}

describe('KanbanBoard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders three status columns with API totals, paginated Load more, and moves tasks via full PUT', async () => {
    const user = userEvent.setup();
    const listSpy = vi
      .spyOn(tasksApi, 'listTasks')
      .mockImplementation(async (params) => {
        if (params.status === 'TODO') {
          if (params.page === 2) {
            return {
              items: [
                {
                  ...todoTask,
                  id: '33333333-3333-4333-8333-333333333333',
                  title: 'Second page TODO task',
                },
              ],
              page: 2,
              limit: 20,
              total: 2,
              totalPages: 2,
            };
          }
          return {
            items: [todoTask],
            page: 1,
            limit: 20,
            total: 2,
            totalPages: 2,
          };
        }
        if (params.status === 'IN_PROGRESS') {
          return {
            items: [inProgressTask],
            page: 1,
            limit: 20,
            total: 1,
            totalPages: 1,
          };
        }
        return emptyPage();
      });

    const updateSpy = vi
      .spyOn(tasksApi, 'updateTask')
      .mockResolvedValue({ ...todoTask, status: 'COMPLETED' });

    renderWithProviders(<KanbanBoard />);

    expect(
      await screen.findByText('Draft architecture doc'),
    ).toBeInTheDocument();
    expect(screen.getByText('Build Kanban UI')).toBeInTheDocument();
    expect(screen.getByTestId('kanban-count-TODO')).toHaveTextContent('2');
    expect(screen.getByTestId('kanban-count-IN_PROGRESS')).toHaveTextContent(
      '1',
    );
    expect(screen.getByTestId('kanban-count-COMPLETED')).toHaveTextContent('0');

    // Load more page 2 in TODO column
    await user.click(screen.getByRole('button', { name: /load more \(1 of 2\)/i }));
    expect(
      await screen.findByText('Second page TODO task'),
    ).toBeInTheDocument();

    // Move task via status select (must send full PUT payload)
    await user.selectOptions(
      screen.getByLabelText(`Change status for ${todoTask.title}`),
      'COMPLETED',
    );

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(todoTask.id, {
        title: todoTask.title,
        description: todoTask.description,
        status: 'COMPLETED',
        dueDate: todoTask.dueDate,
      });
    });

    expect(listSpy).toHaveBeenCalled();
  });

  it('preselects column status in Add dialog and surfaces failed mutation error', async () => {
    const user = userEvent.setup();
    vi.spyOn(tasksApi, 'listTasks').mockImplementation(async (params) => {
      if (params.status === 'TODO') {
        return {
          items: [todoTask],
          page: 1,
          limit: 20,
          total: 1,
          totalPages: 1,
        };
      }
      return emptyPage();
    });

    vi.spyOn(tasksApi, 'updateTask').mockRejectedValueOnce(
      new ApiRequestError(500, {
        statusCode: 500,
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Server failed to update status',
        requestId: 'req-kanban-err',
      }),
    );

    renderWithProviders(<KanbanBoard />);
    expect(
      await screen.findByText('Draft architecture doc'),
    ).toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText(`Change status for ${todoTask.title}`),
      'IN_PROGRESS',
    );

    expect(
      await screen.findByText(/server failed to update status/i),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /add task to in progress/i }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByLabelText(/status/i)).toHaveValue(
      'IN_PROGRESS',
    );
  });
});
