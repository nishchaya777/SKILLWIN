import { cn } from '@/lib/cn';

type Status = 'online' | 'offline' | 'in-game' | 'matchmaking';

interface StatusBadgeProps {
  status: Status;
  className?: string;
}

const statusConfig: Record<
  Status,
  { bg: string; text: string; dot: string; label: string }
> = {
  online: {
    bg: 'bg-success/10',
    text: 'text-success-400',
    dot: 'bg-success-400',
    label: 'Online',
  },
  offline: {
    bg: 'bg-slate-800',
    text: 'text-slate-500',
    dot: 'bg-slate-500',
    label: 'Offline',
  },
  'in-game': {
    bg: 'bg-warning/10',
    text: 'text-warning-400',
    dot: 'bg-warning-400',
    label: 'In Game',
  },
  matchmaking: {
    bg: 'bg-primary/10',
    text: 'text-primary-400',
    dot: 'bg-primary-400',
    label: 'Matchmaking',
  },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
        config.bg,
        config.text,
        className,
      )}
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full flex-shrink-0',
          config.dot,
          status === 'matchmaking' && 'animate-pulse',
        )}
        aria-hidden="true"
      />
      {config.label}
    </span>
  );
}
