'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { LoadingIndicator } from '@/components/ui/loading-indicator';
import { useSession } from '@/hooks/use-auth';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { status } = useSession();
  const router = useRouter();

  React.useEffect(() => {
    if (status === 'authenticated') {
      router.replace('/dashboard');
    }
  }, [status, router]);

  if (status === 'loading' || status === 'authenticated') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4">
        <LoadingIndicator label="Checking session..." />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 py-8 sm:px-8 sm:py-10 lg:px-14 lg:py-12">
      <div className="w-full max-w-[1320px]">
        <div className="lg:relative lg:flex lg:min-h-[620px] lg:items-center lg:justify-end lg:overflow-hidden lg:rounded-[20px] lg:border lg:border-[var(--border)] lg:bg-[#e5eaef] lg:p-14 lg:shadow-[var(--shadow-md)]">
          <div
            className="pointer-events-none absolute inset-0 hidden bg-cover bg-left bg-no-repeat lg:block"
            style={{ backgroundImage: "url('/images/auth-office.jpg')" }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-transparent via-transparent to-white/40 lg:block"
            aria-hidden="true"
          />
          <div className="relative z-10 mx-auto w-full max-w-[420px] lg:mx-0">
            {children}
          </div>
        </div>
      </div>
    </main>
  );
}
