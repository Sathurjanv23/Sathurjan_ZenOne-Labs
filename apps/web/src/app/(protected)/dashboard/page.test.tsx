import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '@/lib/api/auth';
import * as tasksApi from '@/lib/api/tasks';
import { renderWithProviders } from '@/test/test-utils';
import DashboardPage from './page';

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(authApi, 'fetchCurrentUser').mockResolvedValue({
      id: 'u1',
      email: 'user@example.com',
      role: 'USER',
    });
  });

  it('renders task statistics, completion progress, and upcoming tasks', async () => {
    vi.spyOn(tasksApi, 'getTaskStats').mockResolvedValue({
      total: 8,
      todo: 3,
      inProgress: 2,
      completed: 3,
      overdue: 1,
      dueToday: 2,
      upcoming: 4,
      completionPercentage: 38,
      today: '2026-12-01',
    });

    vi.spyOn(tasksApi, 'listTasks').mockResolvedValue({
      items: [
        {
          id: 't1',
          title: 'Finish quarterly review',
          description: 'Submit slides',
          status: 'TODO',
          dueDate: '2026-12-01',
          createdAt: '2026-12-01T09:00:00.000Z',
          updatedAt: '2026-12-01T09:00:00.000Z',
        },
      ],
      page: 1,
      limit: 5,
      total: 8,
      totalPages: 2,
    });

    renderWithProviders(<DashboardPage />);

    expect(await screen.findByText('38%')).toBeInTheDocument();
    expect(screen.getByText('3 of 8 completed')).toBeInTheDocument();
    expect(
      screen.getByRole('progressbar', { name: /task completion percentage/i }),
    ).toHaveAttribute('aria-valuenow', '38');
    expect(screen.getByText('Finish quarterly review')).toBeInTheDocument();
  });
});
