import { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type GradientTextElement = 'span' | 'h1' | 'h2' | 'h3' | 'p';

interface GradientTextProps {
  children: ReactNode;
  as?: GradientTextElement;
  from?: string;
  to?: string;
  className?: string;
}

export function GradientText({
  children,
  as: Component = 'span',
  from = 'from-primary',
  to = 'to-accent',
  className,
}: GradientTextProps) {
  return (
    <Component
      className={cn(
        'bg-gradient-to-r bg-clip-text text-transparent',
        from,
        to,
        className,
      )}
    >
      {children}
    </Component>
  );
}
