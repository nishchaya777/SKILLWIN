'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';

interface QuickNavItem {
  label: string;
  href: string;
  section: string;
}

const NAV_ITEMS: QuickNavItem[] = [
  { label: 'Dashboard', href: '/dashboard', section: 'Main' },
  { label: 'Play Chess', href: '/play', section: 'Main' },
  { label: 'Tournaments', href: '/tournaments', section: 'Main' },
  { label: 'My Tournaments', href: '/tournaments/my', section: 'Main' },
  { label: 'Wallet', href: '/wallet', section: 'Main' },
  { label: 'Leaderboard', href: '/leaderboard', section: 'Main' },
  { label: 'Progression', href: '/progression', section: 'Main' },
  { label: 'Properties', href: '/properties', section: 'Main' },
  { label: 'Profile', href: '/profile', section: 'Main' },
  { label: 'Notifications', href: '/notifications', section: 'Main' },
  { label: 'Game History', href: '/games', section: 'Main' },
  { label: 'Legal & Compliance', href: '/legal', section: 'Main' },
  { label: 'Admin Dashboard', href: '/admin/dashboard', section: 'Admin' },
  { label: 'Admin Users', href: '/admin/users', section: 'Admin' },
  { label: 'Admin KYC', href: '/admin/kyc', section: 'Admin' },
  { label: 'Admin Finance', href: '/admin/finance', section: 'Admin' },
  { label: 'Admin Tournaments', href: '/admin/tournaments', section: 'Admin' },
  { label: 'Admin Properties', href: '/admin/properties', section: 'Admin' },
];

export function useQuickNav() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const router = useRouter();

  const filtered = query.trim()
    ? NAV_ITEMS.filter((item) =>
        item.label.toLowerCase().includes(query.toLowerCase()),
      )
    : NAV_ITEMS;

  const navigate = useCallback(
    (href: string) => {
      setIsOpen(false);
      setQuery('');
      router.push(href);
    },
    [router],
  );

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => {
    setIsOpen(false);
    setQuery('');
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === 'Escape' && isOpen) {
        close();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, close]);

  return { isOpen, open, close, query, setQuery, filtered, navigate };
}
