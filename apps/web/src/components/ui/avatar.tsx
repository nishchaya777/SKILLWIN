import { cn } from '@/lib/cn';

type AvatarSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl';
type AvatarStatus = 'online' | 'in-game' | 'offline';

interface AvatarProps {
  src?: string | null;
  name?: string;
  size?: AvatarSize;
  status?: AvatarStatus;
  className?: string;
}

const sizeMap: Record<AvatarSize, string> = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-16 h-16 text-lg',
  '2xl': 'w-20 h-20 text-xl',
};

const statusDotSize: Record<AvatarSize, string> = {
  sm: 'w-2 h-2',
  md: 'w-2.5 h-2.5',
  lg: 'w-3 h-3',
  xl: 'w-3.5 h-3.5',
  '2xl': 'w-4 h-4',
};

const statusColors: Record<AvatarStatus, string> = {
  online: 'bg-emerald-500',
  'in-game': 'bg-amber-500 animate-pulse',
  offline: 'bg-slate-500',
};

function StatusDot({ status, size }: { status: AvatarStatus; size: AvatarSize }) {
  return (
    <span
      className={cn(
        'absolute bottom-0 right-0 rounded-full ring-2 ring-surface',
        statusDotSize[size],
        statusColors[status],
      )}
      aria-label={status === 'in-game' ? 'In game' : status}
    />
  );
}

export function Avatar({
  src,
  name = '',
  size = 'md',
  status,
  className,
}: AvatarProps) {
  const initials = name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className={cn('relative inline-flex shrink-0', sizeMap[size])}>
      {src ? (
        <img
          src={src}
          alt={name}
          className={cn(
            'rounded-full object-cover w-full h-full',
            className,
          )}
        />
      ) : (
        <div
          className={cn(
            'w-full h-full rounded-full',
            'bg-primary-900/50 text-primary-300',
            'flex items-center justify-center font-semibold',
            className,
          )}
        >
          {initials || '?'}
        </div>
      )}
      {status && <StatusDot status={status} size={size} />}
    </div>
  );
}
