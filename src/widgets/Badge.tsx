import React from 'react';

type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'brand';
type BadgeSize = 'sm' | 'md';

interface BadgeProps {
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  children: React.ReactNode;
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  success: 'bg-[var(--color-success-bg)] text-success border border-success/20',
  danger:  'bg-[var(--color-danger-bg)] text-danger border border-danger/20',
  warning: 'bg-[var(--color-warning-bg)] text-warning border border-warning/20',
  info:    'bg-[var(--color-info-bg)] text-info border border-info/20',
  neutral: 'bg-surface-elevated text-text-muted border border-border',
  brand:   'bg-brand/10 text-brand border border-brand/20',
};

const dotColors: Record<BadgeVariant, string> = {
  success: 'bg-success',
  danger:  'bg-danger',
  warning: 'bg-warning',
  info:    'bg-info',
  neutral: 'bg-text-muted',
  brand:   'bg-brand',
};

const sizeStyles: Record<BadgeSize, string> = {
  sm: 'text-[10px] px-1.5 py-0.5 gap-1',
  md: 'text-xs px-2.5 py-1 gap-1.5',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  size = 'md',
  dot = true,
  children,
  className = '',
}) => {
  return (
    <span
      className={[
        'inline-flex items-center font-medium rounded-full leading-none',
        variantStyles[variant],
        sizeStyles[size],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {dot && (
        <span
          className={[
            'rounded-full shrink-0 pulse-dot',
            dotColors[variant],
            size === 'sm' ? 'w-1 h-1' : 'w-1.5 h-1.5',
          ].join(' ')}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
};

export default Badge;
