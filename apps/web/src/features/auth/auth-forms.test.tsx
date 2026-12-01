import { cleanup, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiRequestError } from '@/lib/api/client';
import * as authApi from '@/lib/api/auth';
import ProtectedLayout from '@/app/(protected)/layout';
import { LoginForm } from './login-form';
import { RegisterForm } from './register-form';
import { renderWithProviders } from '@/test/test-utils';

const mockPush = vi.fn();
const mockReplace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  usePathname: () => '/dashboard',
  useSearchParams: () => new URLSearchParams(),
}));

describe('Auth forms and ProtectedLayout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('validates password confirmation mismatch on RegisterForm', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterForm />);

    await user.type(screen.getByLabelText(/^email$/i), 'test@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'secure-password-123');
    await user.type(
      screen.getByLabelText(/confirm password/i),
      'mismatch-password-123',
    );
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(
      await screen.findByText(/passwords do not match/i),
    ).toBeInTheDocument();
  });

  it('handles duplicate email 409 and successful registration redirect', async () => {
    const user = userEvent.setup();
    const regSpy = vi.spyOn(authApi, 'registerUser');
    regSpy.mockRejectedValueOnce(
      new ApiRequestError(409, {
        statusCode: 409,
        code: 'EMAIL_ALREADY_EXISTS',
        message: 'Exists',
        requestId: 'req-1',
      }),
    );

    renderWithProviders(<RegisterForm />);

    await user.type(screen.getByLabelText(/^email$/i), 'dup@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'secure-password-123');
    await user.type(
      screen.getByLabelText(/confirm password/i),
      'secure-password-123',
    );
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(
      await screen.findByText(/an account with this email already exists/i),
    ).toBeInTheDocument();

    regSpy.mockResolvedValueOnce({
      id: 'u1',
      email: 'dup@example.com',
      role: 'USER',
    });
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/login?registered=1');
    });
  });

  it('displays invalid credentials error on 401 and redirects to /dashboard on login', async () => {
    const user = userEvent.setup();
    const loginSpy = vi.spyOn(authApi, 'loginUser');
    loginSpy.mockRejectedValueOnce(
      new ApiRequestError(401, {
        statusCode: 401,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid',
        requestId: 'req-2',
      }),
    );

    renderWithProviders(<LoginForm />);

    await user.type(screen.getByLabelText(/^email$/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'wrong-pass');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(
      await screen.findByText(/invalid email or password/i),
    ).toBeInTheDocument();

    loginSpy.mockResolvedValueOnce({
      id: 'u1',
      email: 'alice@example.com',
      role: 'USER',
    });
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('redirects unauthenticated 401 to /login, but shows retry on temporary network error', async () => {
    const meSpy = vi.spyOn(authApi, 'fetchCurrentUser');
    meSpy.mockRejectedValueOnce(
      new ApiRequestError(401, {
        statusCode: 401,
        code: 'UNAUTHORIZED',
        message: 'Unauthorized',
        requestId: 'req-3',
      }),
    );

    renderWithProviders(
      <ProtectedLayout>
        <div>Secret content</div>
      </ProtectedLayout>,
    );

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/login');
    });

    cleanup();
    mockReplace.mockClear();
    meSpy.mockRejectedValue(
      new ApiRequestError(0, null, {
        isNetworkError: true,
        message: 'Unable to reach the server.',
      }),
    );

    renderWithProviders(
      <ProtectedLayout>
        <div>Secret content</div>
      </ProtectedLayout>,
    );

    expect(
      await screen.findByText(
        /unable to verify session/i,
        {},
        { timeout: 3000 },
      ),
    ).toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
