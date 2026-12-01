import * as React from 'react';
import { Loader2 } from 'lucide-react';

export interface LoadingIndicatorProps {
  label?: string;
}

export function LoadingIndicator({
  label = 'Loading...',
}: LoadingIndicatorProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 py-8 text-sm text-[var(--muted)]"
    >
      <Loader2 className="h-5 w-5 animate-spin text-[var(--primary)]" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
