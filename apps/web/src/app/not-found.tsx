import Link from 'next/link';
import { CheckSquare } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-6 py-16">
      <div className="w-full max-w-md rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-[var(--shadow-md)]">
        <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] bg-[var(--primary-soft)]">
          <CheckSquare
            className="h-5 w-5 text-[var(--primary)]"
            aria-hidden="true"
          />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-[var(--text)]">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          The page you requested does not exist or has moved.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--primary)] px-5 py-2 text-sm font-semibold text-[var(--primary-foreground)] transition-colors hover:bg-[var(--primary-hover)]"
          >
            Go to Dashboard
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-10 items-center justify-center rounded-full border border-[var(--input-border)] bg-[var(--surface)] px-5 py-2 text-sm font-medium text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)]"
          >
            Sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
