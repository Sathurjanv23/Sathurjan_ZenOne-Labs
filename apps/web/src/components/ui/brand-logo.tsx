import * as React from 'react';

export interface BrandLogoProps {
  variant?: 'full' | 'icon';
  theme?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const ICON_SIZES = {
  sm: 'h-7 w-7',
  md: 'h-8 w-8',
  lg: 'h-9 w-9',
} as const;

const TEXT_SIZES = {
  sm: 'text-[15px]',
  md: 'text-base',
  lg: 'text-lg',
} as const;

export function BrandLogo({
  variant = 'full',
  theme = 'light',
  size = 'md',
  className = '',
}: BrandLogoProps) {
  const isDark = theme === 'dark';

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`.trim()}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 32 32"
        fill="none"
        className={`${ICON_SIZES[size]} shrink-0`}
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" fill="#1967D2" />
        <rect
          x="7"
          y="9"
          width="9"
          height="2.4"
          rx="1.2"
          fill="#FFFFFF"
          fillOpacity="0.92"
        />
        <rect
          x="7"
          y="14.2"
          width="6"
          height="2.4"
          rx="1.2"
          fill="#FFFFFF"
          fillOpacity="0.72"
        />
        <path
          d="M11.5 21.5L15.2 25L24.5 14.5"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {variant === 'full' && (
        <span
          className={`font-bold tracking-tight ${TEXT_SIZES[size]} ${
            isDark ? 'text-slate-50' : 'text-[var(--text)]'
          }`}
        >
          Task
          <span className={isDark ? 'text-blue-400' : 'text-[#1967D2]'}>
            Flow
          </span>
        </span>
      )}
    </span>
  );
}
