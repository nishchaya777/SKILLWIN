'use client';

import { createContext, useContext, useState, ReactNode } from 'react';
import { cn } from '@/lib/cn';

type TabListVariant = 'underline' | 'pills';

interface TabsContextType {
  activeTab: string;
  setActiveTab: (id: string) => void;
  variant: TabListVariant;
}

const TabsContext = createContext<TabsContextType>({
  activeTab: '',
  setActiveTab: () => {},
  variant: 'underline',
});

interface TabsProps {
  defaultTab: string;
  children: ReactNode;
  className?: string;
  onChange?: (id: string) => void;
}

export function Tabs({ defaultTab, children, className, onChange }: TabsProps) {
  const [activeTab, setActiveTabState] = useState(defaultTab);
  const [variant, setVariant] = useState<TabListVariant>('underline');

  function setActiveTab(id: string) {
    setActiveTabState(id);
    onChange?.(id);
  }

  return (
    <TabsContext.Provider value={{ activeTab, setActiveTab, variant }}>
      <div className={cn(className)}>{children}</div>
    </TabsContext.Provider>
  );
}

interface TabListProps {
  children: ReactNode;
  variant?: TabListVariant;
  className?: string;
}

export function TabList({
  children,
  variant = 'underline',
  className,
}: TabListProps) {
  const ctx = useContext(TabsContext);
  // Propagate variant to context consumers via a wrapper
  return (
    <TabsContext.Provider value={{ ...ctx, variant }}>
      <div
        role="tablist"
        className={cn(
          'flex',
          variant === 'underline' && 'gap-1 border-b border-surface-200',
          variant === 'pills' && 'gap-2 rounded-lg bg-surface p-1',
          className,
        )}
      >
        {children}
      </div>
    </TabsContext.Provider>
  );
}

interface TabProps {
  id: string;
  children: ReactNode;
  className?: string;
}

export function Tab({ id, children, className }: TabProps) {
  const { activeTab, setActiveTab, variant } = useContext(TabsContext);
  const isActive = activeTab === id;

  return (
    <button
      role="tab"
      aria-selected={isActive}
      aria-controls={`tabpanel-${id}`}
      id={`tab-${id}`}
      onClick={() => setActiveTab(id)}
      className={cn(
        'text-sm font-medium transition-colors',
        // Underline variant
        variant === 'underline' && [
          'px-4 py-2.5 border-b-2 -mb-px',
          isActive
            ? 'text-primary-400 border-primary'
            : 'text-slate-400 border-transparent hover:text-slate-200 hover:border-slate-600',
        ],
        // Pills variant
        variant === 'pills' && [
          'px-4 py-2 rounded-md',
          isActive
            ? 'bg-primary text-white'
            : 'text-slate-400 hover:text-slate-200',
        ],
        className,
      )}
    >
      {children}
    </button>
  );
}

interface TabPanelProps {
  id: string;
  children: ReactNode;
  className?: string;
}

export function TabPanel({ id, children, className }: TabPanelProps) {
  const { activeTab } = useContext(TabsContext);
  if (activeTab !== id) return null;

  return (
    <div
      role="tabpanel"
      id={`tabpanel-${id}`}
      aria-labelledby={`tab-${id}`}
      className={cn('pt-4 animate-fade-in', className)}
    >
      {children}
    </div>
  );
}
