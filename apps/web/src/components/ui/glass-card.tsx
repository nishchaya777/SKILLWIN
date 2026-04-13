import { forwardRef, HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

type GlassCardPadding = 'none' | 'sm' | 'md' | 'lg';

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  hover?: boolean;
  padding?: GlassCardPadding;
}

const paddingStyles: Record<GlassCardPadding, string> = {
  none: '',
  sm: 'p-3',
  md: 'p-5',
  lg: 'p-8',
};

export const GlassCard = forwardRef<HTMLDivElement, GlassCardProps>(
  ({ className, hover = false, padding = 'md', children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'glass-card rounded-xl',
          paddingStyles[padding],
          hover &&
            'hover:shadow-glow-sm hover:border-primary/20 transition-all duration-200',
          className,
        )}
        {...props}
      >
        {children}
      </div>
    );
  },
);

GlassCard.displayName = 'GlassCard';
