import * as React from 'react';

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', hasError = false, ...props }, ref) => {
    return (
      <input
        ref={ref}
        aria-invalid={hasError || undefined}
        className={`block w-full min-h-11 rounded-[var(--radius-md)] border bg-[var(--surface)] px-3.5 py-2 text-sm text-[var(--text)] placeholder:text-[var(--muted)] transition-colors duration-150 disabled:cursor-not-allowed disabled:bg-[var(--surface-muted)] ${
          hasError
            ? 'border-[var(--danger)]'
            : 'border-[var(--input-border)] hover:border-[var(--text)]'
        } ${className}`}
        {...props}
      />
    );
  },
);

Input.displayName = 'Input';
