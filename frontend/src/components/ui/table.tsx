import { ReactNode } from 'react';

interface TableElementProps {
  children: ReactNode;
  className?: string;
}

export function Table({ children, className = '' }: TableElementProps) {
  return (
    <div className="overflow-x-auto">
      <table className={`w-full text-sm ${className}`}>{children}</table>
    </div>
  );
}

export function Thead({ children, className = '' }: TableElementProps) {
  return <thead className={`sticky top-0 bg-gray-50 ${className}`}>{children}</thead>;
}

export function Tbody({ children, className = '' }: TableElementProps) {
  return <tbody className={`divide-y divide-gray-100 ${className}`}>{children}</tbody>;
}

export function Tr({ children, className = '' }: TableElementProps) {
  return <tr className={`hover:bg-gray-50/50 transition-colors ${className}`}>{children}</tr>;
}

export function Th({ children, className = '' }: TableElementProps) {
  return (
    <th className={`px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider ${className}`}>
      {children}
    </th>
  );
}

export function Td({ children, className = '' }: TableElementProps) {
  return <td className={`px-4 py-3 ${className}`}>{children}</td>;
}
