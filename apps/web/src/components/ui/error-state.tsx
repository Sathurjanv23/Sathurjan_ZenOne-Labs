import * as React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from './button';

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-[var(--danger-border)] bg-[var(--danger-bg)] px-6 py-10 text-center"
    >
      <AlertTriangle
        className="h-9 w-9 text-[var(--danger)]"
        aria-hidden="true"
      />
      <h3 className="mt-3 text-base font-semibold text-[var(--danger)]">
        {title}
      </h3>
      <p className="mt-1 max-w-md text-sm text-[var(--text)]">{message}</p>
      {onRetry && (
        <div className="mt-4">
          <Button variant="outline" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}
