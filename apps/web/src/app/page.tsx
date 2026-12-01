import { CheckSquare, Server } from 'lucide-react';

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <CheckSquare className="h-7 w-7 text-[var(--primary)]" aria-hidden="true" />
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
            TaskFlow
          </h1>
        </div>

        <p className="mt-4 text-base leading-relaxed text-[var(--muted)]">
          Personal task manager foundation. Authentication and task management
          workflows will be added in subsequent phases.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[var(--border)] pt-6 text-sm text-[var(--muted)]">
          <span className="inline-flex items-center gap-2 rounded-md border border-[var(--border)] px-3 py-1.5">
            <Server className="h-4 w-4" aria-hidden="true" />
            API proxy: <code className="font-mono text-[var(--text)]">/api/*</code>
          </span>
        </div>
      </div>
    </main>
  );
}
