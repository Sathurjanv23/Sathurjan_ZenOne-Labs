'use client';

import Link from 'next/link';
import { CheckSquare, ArrowRight } from 'lucide-react';
import { useSession } from '@/hooks/use-auth';

export default function HomePage() {
  const { status } = useSession();

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--surface)] p-8 shadow-[var(--shadow-sm)]">
        <div className="flex items-center gap-3">
          <CheckSquare
            className="h-7 w-7 text-[var(--primary)]"
            aria-hidden="true"
          />
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
            TaskFlow
          </h1>
        </div>

        <p className="mt-4 text-base leading-relaxed text-[var(--muted)]">
          A focused personal task manager. Organize your tasks, track progress,
          and manage due dates securely.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[var(--border-subtle)] pt-6">
          {status === 'authenticated' ? (
            <Link
              href="/dashboard"
              className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)]"
            >
              Open Dashboard
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)]"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-muted)]"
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
