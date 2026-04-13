import { cn } from '@/lib/cn';

type SkeletonVariant = 'text' | 'circular' | 'rectangular';

interface SkeletonBaseProps {
  className?: string;
}

interface SkeletonTextProps extends SkeletonBaseProps {
  variant?: 'text';
  width?: string | number;
  height?: never;
}

interface SkeletonCircularProps extends SkeletonBaseProps {
  variant: 'circular';
  width: string | number;
  height?: never;
}

interface SkeletonRectangularProps extends SkeletonBaseProps {
  variant: 'rectangular';
  width?: string | number;
  height?: string | number;
}

type SkeletonProps =
  | SkeletonTextProps
  | SkeletonCircularProps
  | SkeletonRectangularProps;

const variantStyles: Record<SkeletonVariant, string> = {
  text: 'h-4 w-full rounded',
  circular: 'rounded-full',
  rectangular: 'rounded-lg',
};

export function Skeleton({
  variant = 'text',
  width,
  height,
  className,
}: SkeletonProps) {
  const sizeStyle: React.CSSProperties = {};

  if (variant === 'circular') {
    const size = typeof width === 'number' ? `${width}px` : width;
    sizeStyle.width = size;
    sizeStyle.height = size;
  } else {
    if (width) {
      sizeStyle.width = typeof width === 'number' ? `${width}px` : width;
    }
    if (variant === 'rectangular' && height) {
      sizeStyle.height = typeof height === 'number' ? `${height}px` : height;
    }
  }

  return (
    <div
      role="status"
      aria-label="Loading"
      className={cn(
        'shimmer bg-surface-200/60',
        variantStyles[variant],
        className,
      )}
      style={sizeStyle}
    />
  );
}
