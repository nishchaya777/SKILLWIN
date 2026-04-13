'use client';

import { cn } from '@/lib/cn';

type ProgressBarVariant =
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'gradient';

type ProgressBarSize = 'sm' | 'md' | 'lg';

interface ProgressBarProps {
  value: number;
  variant?: ProgressBarVariant;
  size?: ProgressBarSize;
  showLabel?: boolean;
  className?: string;
}

const variantStyles: Record<ProgressBarVariant, string> = {
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  gradient: 'bg-gradient-to-r from-primary to-accent',
};

const sizeStyles: Record<ProgressBarSize, string> = {
  sm: 'h-1.5',
  md: 'h-2.5',
  lg: 'h-4',
};

export function ProgressBar({
  value,
  variant = 'primary',
  size = 'md',
  showLabel = false,
  className,
}: ProgressBarProps) {
  const clampedValue = Math.min(100, Math.max(0, value));

  return (
    <div className={cn('w-full', className)}>
      {showLabel && size !== 'lg' && (
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs text-slate-400">Progress</span>
          <span className="text-xs font-mono font-medium text-slate-300">
            {clampedValue}%
          </span>
        </div>
      )}

      <div
        className={cn(
          'w-full bg-surface-200 rounded-full overflow-hidden',
          sizeStyles[size],
        )}
        role="progressbar"
        aria-valuenow={clampedValue}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={cn(
            'h-full rounded-full transition-all duration-500 ease-out',
            variantStyles[variant],
            showLabel && size === 'lg' && 'flex items-center justify-end',
          )}
          style={{ width: `${clampedValue}%` }}
        >
          {showLabel && size === 'lg' && clampedValue > 10 && (
            <span className="text-[10px] font-mono font-bold text-white pr-2">
              {clampedValue}%
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
