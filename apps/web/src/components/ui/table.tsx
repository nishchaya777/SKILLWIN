import { cn } from '@/lib/cn';

interface TableProps {
  children: React.ReactNode;
  className?: string;
}

export function Table({ children, className }: TableProps) {
  return (
    <div className="overflow-x-auto">
      <table className={cn('w-full text-sm', className)}>{children}</table>
    </div>
  );
}

export function Thead({ children, className }: TableProps) {
  return (
    <thead className={cn('bg-surface-200/50 border-b border-surface-200', className)}>
      {children}
    </thead>
  );
}

export function Tbody({ children, className }: TableProps) {
  return (
    <tbody className={cn('divide-y divide-surface-200', className)}>
      {children}
    </tbody>
  );
}

export function Tr({ children, className }: TableProps) {
  return (
    <tr className={cn('hover:bg-surface-200/30 transition-colors', className)}>
      {children}
    </tr>
  );
}

export function Th({ children, className }: TableProps) {
  return (
    <th
      className={cn(
        'px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider',
        className,
      )}
    >
      {children}
    </th>
  );
}

export function Td({ children, className }: TableProps) {
  return (
    <td className={cn('px-4 py-3 text-slate-300', className)}>
      {children}
    </td>
  );
}
