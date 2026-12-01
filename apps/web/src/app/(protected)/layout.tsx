'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/app-shell';
import { ErrorState } from '@/components/ui/error-state';
import { LoadingIndicator } from '@/components/ui/loading-indicator';
import { useSession } from '@/hooks/use-auth';

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, status, error, refetch } = useSession();
  const router = useRouter();

  React.useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/login');
    }
  }, [status, router]);

  if (status === 'loading' || status === 'unauthenticated') {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <LoadingIndicator label="Verifying your session..." />
      </main>
    );
  }

  if (status === 'error' || !user) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg items-center justify-center px-4">
        <ErrorState
          title="Unable to verify session"
          message={
            error?.message ??
            'The server is temporarily unreachable. Please try again.'
          }
          onRetry={() => void refetch()}
        />
      </main>
    );
  }

  return <AppShell user={user}>{children}</AppShell>;
}
