import * as React from 'react';

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className = '', hasError = false, children, ...props }, ref) => {
    return (
      <select
        ref={ref}
        aria-invalid={hasError || undefined}
        className={`block w-full min-h-10 rounded-[var(--radius-md)] border bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)] transition-colors duration-150 disabled:cursor-not-allowed disabled:bg-[var(--surface-muted)] ${
          hasError
            ? 'border-[var(--danger)]'
            : 'border-[var(--input-border)] hover:border-[var(--text)]'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
    );
  },
);

Select.displayName = 'Select';
