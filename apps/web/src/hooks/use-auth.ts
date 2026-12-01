'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import {
  AuthCredentialsPayload,
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '@/lib/api/auth';
import { ApiRequestError } from '@/lib/api/client';
import { queryKeys } from '@/lib/api/query-keys';
import { AuthUser } from '@/types/api';

export type SessionStatus =
  | 'loading'
  | 'authenticated'
  | 'unauthenticated'
  | 'error';

export function useSession() {
  const query = useQuery<AuthUser, ApiRequestError>({
    queryKey: queryKeys.auth.me(),
    queryFn: ({ signal }) => fetchCurrentUser(signal),
    retry: (failureCount, error) => {
      if (error instanceof ApiRequestError && error.statusCode === 401) {
        return false;
      }
      return failureCount < 1;
    },
  });

  let status: SessionStatus = 'loading';
  if (query.isPending) {
    status = 'loading';
  } else if (query.isSuccess) {
    status = 'authenticated';
  } else if (
    query.error instanceof ApiRequestError &&
    query.error.statusCode === 401
  ) {
    status = 'unauthenticated';
  } else if (query.isError) {
    status = 'error';
  }

  return {
    user: query.data ?? null,
    status,
    error: query.error ?? null,
    refetch: query.refetch,
  };
}

export function useRegister() {
  return useMutation<AuthUser, ApiRequestError, AuthCredentialsPayload>({
    mutationFn: (payload) => registerUser(payload),
  });
}

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation<AuthUser, ApiRequestError, AuthCredentialsPayload>({
    mutationFn: (payload) => loginUser(payload),
    onSuccess: (user) => {
      queryClient.clear();
      queryClient.setQueryData(queryKeys.auth.me(), user);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation<void, ApiRequestError, void>({
    mutationFn: () => logoutUser(),
    onSuccess: () => {
      queryClient.clear();
      router.replace('/login');
    },
  });
}
