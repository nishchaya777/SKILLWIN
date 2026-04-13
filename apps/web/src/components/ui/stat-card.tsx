'use client';

import { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface StatCardTrend {
  value: number;
  positive: boolean;
}

type StatCardVariant = 'default' | 'gradient';

interface StatCardProps {
  icon: ReactNode;
  label: string;
  value: string | number;
  trend?: StatCardTrend;
  variant?: StatCardVariant;
  className?: string;
}

const variantStyles: Record<StatCardVariant, string> = {
  default: 'bg-surface border border-surface-200',
  gradient:
    'bg-gradient-to-br from-primary/10 to-accent/10 border border-primary/20',
};

export function StatCard({
  icon,
  label,
  value,
  trend,
  variant = 'default',
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        'rounded-xl p-5 transition-all duration-200',
        variantStyles[variant],
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-3">
          <div className="rounded-lg bg-surface-200/50 p-2.5 w-fit">
            {icon}
          </div>
          <div>
            <p className="text-sm text-slate-400">{label}</p>
            <p className="font-mono text-2xl font-bold text-slate-100 mt-1">
              {value}
            </p>
          </div>
        </div>

        {trend && (
          <div
            className={cn(
              'inline-flex items-center gap-0.5 text-xs font-medium',
              trend.positive ? 'text-success-400' : 'text-danger-400',
            )}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 16 16"
              fill="currentColor"
              className={cn('h-3.5 w-3.5', !trend.positive && 'rotate-180')}
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M8 3.293l4.354 4.354-.708.706L8.5 5.207V13h-1V5.207L4.354 8.353l-.708-.706L8 3.293z"
                clipRule="evenodd"
              />
            </svg>
            {trend.value}%
          </div>
        )}
      </div>
    </div>
  );
}
