import Link from 'next/link';
import { CheckSquare } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 py-16 text-center">
      <CheckSquare
        className="h-9 w-9 text-[var(--primary)]"
        aria-hidden="true"
      />
      <h1 className="mt-4 text-2xl font-semibold text-[var(--text)]">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-[var(--muted)]">
        The page you requested does not exist or has moved.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/dashboard"
          className="inline-flex min-h-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)]"
        >
          Go to Dashboard
        </Link>
        <Link
          href="/login"
          className="inline-flex min-h-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-muted)]"
        >
          Sign in
        </Link>
      </div>
    </main>
  );
}
