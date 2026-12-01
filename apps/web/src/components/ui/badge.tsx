import * as React from 'react';

export type BadgeVariant = 'neutral' | 'info' | 'success' | 'danger' | 'warning';

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral:
    'bg-[var(--surface-muted)] text-[var(--text)] border-[var(--border-subtle)]',
  info: 'bg-[var(--info-bg)] text-[var(--info)] border-[var(--info-border)]',
  success:
    'bg-[var(--success-bg)] text-[var(--success)] border-[var(--success-border)]',
  danger:
    'bg-[var(--danger-bg)] text-[var(--danger)] border-[var(--danger-border)]',
  warning:
    'bg-[var(--warning-bg)] text-[var(--warning)] border-[var(--warning-border)]',
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({
  variant = 'neutral',
  className = '',
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${BADGE_CLASSES[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
