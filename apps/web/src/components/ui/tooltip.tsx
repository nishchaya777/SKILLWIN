import { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type TooltipPosition = 'top' | 'bottom' | 'left' | 'right';

interface TooltipProps {
  children: ReactNode;
  content: string;
  position?: TooltipPosition;
  className?: string;
}

const positionStyles: Record<TooltipPosition, string> = {
  top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
  left: 'right-full top-1/2 -translate-y-1/2 mr-2',
  right: 'left-full top-1/2 -translate-y-1/2 ml-2',
};

const arrowStyles: Record<TooltipPosition, string> = {
  top: 'top-full left-1/2 -translate-x-1/2 border-t-surface-300 border-x-transparent border-b-transparent',
  bottom:
    'bottom-full left-1/2 -translate-x-1/2 border-b-surface-300 border-x-transparent border-t-transparent',
  left: 'left-full top-1/2 -translate-y-1/2 border-l-surface-300 border-y-transparent border-r-transparent',
  right:
    'right-full top-1/2 -translate-y-1/2 border-r-surface-300 border-y-transparent border-l-transparent',
};

export function Tooltip({
  children,
  content,
  position = 'top',
  className,
}: TooltipProps) {
  return (
    <div className={cn('relative inline-flex group/tooltip', className)}>
      {children}

      <div
        role="tooltip"
        className={cn(
          'absolute z-50 pointer-events-none',
          'invisible opacity-0 group-hover/tooltip:visible group-hover/tooltip:opacity-100',
          'transition-opacity duration-150',
          positionStyles[position],
        )}
      >
        <div className="relative whitespace-nowrap bg-surface-300 text-slate-200 text-xs px-2 py-1 rounded shadow-lg">
          {content}
          <span
            className={cn(
              'absolute w-0 h-0 border-4',
              arrowStyles[position],
            )}
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
}
