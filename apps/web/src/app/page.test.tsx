import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import * as authApi from '@/lib/api/auth';
import { ApiRequestError } from '@/lib/api/client';
import { renderWithProviders } from '@/test/test-utils';
import HomePage from './page';

describe('HomePage', () => {
  it('renders TaskFlow entry page with sign in and register links when unauthenticated', async () => {
    vi.spyOn(authApi, 'fetchCurrentUser').mockRejectedValue(
      new ApiRequestError(401, null),
    );
    renderWithProviders(<HomePage />);
    expect(
      screen.getByRole('heading', { name: 'TaskFlow' }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('link', { name: /sign in/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /create account/i }),
    ).toBeInTheDocument();
  });
});
