'use client';

import Link from 'next/link';
import { ArrowRight, CheckSquare } from 'lucide-react';
import { useSession } from '@/hooks/use-auth';

export default function HomePage() {
  const { status } = useSession();

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 py-12 sm:px-6">
      <div className="w-full max-w-xl rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface)] p-8 shadow-[var(--shadow-md)] sm:p-10">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--primary-soft)]">
            <CheckSquare
              className="h-5 w-5 text-[var(--primary)]"
              aria-hidden="true"
            />
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text)] sm:text-[28px]">
            TaskFlow
          </h1>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[var(--muted)] sm:text-base">
          A focused personal task manager. Organize your tasks, track progress,
          and manage due dates securely.
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-[var(--border)] pt-6">
          {status === 'authenticated' ? (
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--primary)] px-6 py-2.5 text-sm font-semibold text-[var(--primary-foreground)] shadow-[var(--shadow-sm)] transition-colors hover:bg-[var(--primary-hover)]"
            >
              Open Dashboard
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--primary)] px-6 py-2.5 text-sm font-semibold text-[var(--primary-foreground)] shadow-[var(--shadow-sm)] transition-colors hover:bg-[var(--primary-hover)]"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--input-border)] bg-[var(--surface)] px-6 py-2.5 text-sm font-medium text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)]"
              >
                Create account
              </Link>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
