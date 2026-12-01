import * as React from 'react';

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className = '', hasError = false, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        aria-invalid={hasError || undefined}
        className={`block w-full rounded-[var(--radius-md)] border bg-[var(--surface)] px-3.5 py-2 text-sm text-[var(--text)] placeholder:text-[var(--muted)] transition-colors duration-150 disabled:cursor-not-allowed disabled:bg-[var(--surface-muted)] ${
          hasError
            ? 'border-[var(--danger)]'
            : 'border-[var(--input-border)] hover:border-[var(--text)]'
        } ${className}`}
        {...props}
      />
    );
  },
);

Textarea.displayName = 'Textarea';
