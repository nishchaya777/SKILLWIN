import { cn } from '@/lib/cn';

type SpinnerColor = 'primary' | 'accent' | 'white' | 'current';

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  color?: SpinnerColor;
  className?: string;
}

const sizeMap = {
  sm: 'h-4 w-4 border-2',
  md: 'h-8 w-8 border-4',
  lg: 'h-12 w-12 border-4',
} as const;

const colorMap: Record<SpinnerColor, string> = {
  primary: 'border-primary border-t-transparent',
  accent: 'border-accent border-t-transparent',
  white: 'border-white border-t-transparent',
  current: 'border-current border-t-transparent',
} as const;

export function Spinner({ size = 'md', color = 'primary', className }: SpinnerProps) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={cn(
        'animate-spin rounded-full',
        sizeMap[size],
        colorMap[color],
        className,
      )}
    />
  );
}
