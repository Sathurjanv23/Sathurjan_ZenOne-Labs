import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as adminApi from '@/lib/api/admin';
import * as authApi from '@/lib/api/auth';
import { renderWithProviders } from '@/test/test-utils';
import AdminPage from './page';

describe('AdminPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders Access Denied for standard USER role without querying admin endpoints', async () => {
    vi.spyOn(authApi, 'fetchCurrentUser').mockResolvedValue({
      id: 'u1',
      email: 'member@example.com',
      role: 'USER',
    });
    const statsSpy = vi.spyOn(adminApi, 'getAdminStats');
    const usersSpy = vi.spyOn(adminApi, 'listAdminUsers');

    renderWithProviders(<AdminPage />);

    expect(await screen.findByText(/access denied/i)).toBeInTheDocument();
    expect(statsSpy).not.toHaveBeenCalled();
    expect(usersSpy).not.toHaveBeenCalled();
  });

  it('renders platform statistics and user directory for ADMIN role', async () => {
    vi.spyOn(authApi, 'fetchCurrentUser').mockResolvedValue({
      id: 'a1',
      email: 'admin@example.com',
      role: 'ADMIN',
    });
    vi.spyOn(adminApi, 'getAdminStats').mockResolvedValue({
      totalUsers: 12,
      userCount: 11,
      adminCount: 1,
      totalTasks: 40,
      todoTasks: 15,
      inProgressTasks: 10,
      completedTasks: 15,
    });
    vi.spyOn(adminApi, 'listAdminUsers').mockResolvedValue({
      items: [
        {
          id: 'u1',
          email: 'alice@example.com',
          role: 'USER',
          createdAt: '2026-12-01T10:00:00.000Z',
        },
      ],
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
    });

    renderWithProviders(<AdminPage />);

    expect(await screen.findByText('12')).toBeInTheDocument();
    expect(screen.getByText('40')).toBeInTheDocument();
    expect(await screen.findByText('alice@example.com')).toBeInTheDocument();
  });
});
