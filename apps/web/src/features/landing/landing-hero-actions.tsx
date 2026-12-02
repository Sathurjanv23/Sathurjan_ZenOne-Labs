'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useSession } from '@/hooks/use-auth';

export function LandingHeroActions() {
  const { status } = useSession();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (mounted && status === 'authenticated') {
    return (
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Link
          href="/dashboard"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--primary)] px-6 py-2.5 text-sm font-semibold text-[var(--primary-foreground)] shadow-[var(--shadow-sm)] transition-colors hover:bg-[var(--primary-hover)]"
        >
          Open Workspace
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <a
          href="#how-it-works"
          className="inline-flex min-h-11 items-center rounded-full border border-[var(--input-border)] bg-[var(--surface)] px-5 py-2.5 text-sm font-medium text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)]"
        >
          See How It Works
        </a>
      </div>
    );
  }

  return (
    <div className="mt-8 flex flex-wrap items-center gap-3">
      <Link
        href="/register"
        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--primary)] px-6 py-2.5 text-sm font-semibold text-[var(--primary-foreground)] shadow-[var(--shadow-sm)] transition-colors hover:bg-[var(--primary-hover)]"
      >
        Get Started Free
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
      <Link
        href="/login"
        className="inline-flex min-h-11 items-center rounded-full border border-[var(--input-border)] bg-[var(--surface)] px-6 py-2.5 text-sm font-medium text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)]"
      >
        Sign In
      </Link>
      <a
        href="#how-it-works"
        className="inline-flex min-h-11 items-center px-3 py-2 text-sm font-medium text-[var(--primary)] hover:underline underline-offset-4"
      >
        See How It Works
      </a>
    </div>
  );
}
