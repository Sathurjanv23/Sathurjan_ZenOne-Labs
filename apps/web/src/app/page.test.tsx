import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import * as authApi from '@/lib/api/auth';
import { ApiRequestError } from '@/lib/api/client';
import { renderWithProviders } from '@/test/test-utils';
import HomePage from './page';

describe('HomePage', () => {
  it('renders SaaS landing page with navigation anchors and auth CTAs when unauthenticated', async () => {
    vi.spyOn(authApi, 'fetchCurrentUser').mockRejectedValue(
      new ApiRequestError(401, null),
    );
    renderWithProviders(<HomePage />);

    expect(
      screen.getByRole('heading', { name: /organize your work\./i }),
    ).toBeInTheDocument();

    const registerLinks = screen.getAllByRole('link', {
      name: /get started free/i,
    });
    expect(registerLinks[0]).toHaveAttribute('href', '/register');

    const signInLinks = screen.getAllByRole('link', { name: /^sign in$/i });
    expect(signInLinks.length).toBeGreaterThanOrEqual(1);
    expect(signInLinks[0]).toHaveAttribute('href', '/login');

    expect(
      screen.getAllByRole('link', { name: /features/i })[0],
    ).toHaveAttribute('href', '#features');
    expect(
      screen.getAllByRole('link', { name: /how it works/i })[0],
    ).toHaveAttribute('href', '#how-it-works');
    expect(
      screen.getAllByRole('link', { name: /security/i })[0],
    ).toHaveAttribute('href', '#security');

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /open menu/i }));
    expect(
      screen.getByRole('navigation', { name: /mobile landing navigation/i }),
    ).toBeInTheDocument();
  });
});
