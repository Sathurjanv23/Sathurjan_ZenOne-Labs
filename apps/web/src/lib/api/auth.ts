import { AuthUser } from '@/types/api';
import { apiFetch } from './client';

export interface AuthCredentialsPayload {
  email: string;
  password: string;
}

export function registerUser(
  payload: AuthCredentialsPayload,
): Promise<AuthUser> {
  return apiFetch<AuthUser>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginUser(payload: AuthCredentialsPayload): Promise<AuthUser> {
  return apiFetch<AuthUser>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchCurrentUser(signal?: AbortSignal): Promise<AuthUser> {
  return apiFetch<AuthUser>('/auth/me', {
    method: 'GET',
    signal,
  });
}

export function logoutUser(): Promise<void> {
  return apiFetch<void>('/auth/logout', {
    method: 'POST',
  });
}
