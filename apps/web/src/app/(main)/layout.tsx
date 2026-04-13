'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { LogOut, ChevronDown, Settings, Scale } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { Sidebar } from '@/components/layout/sidebar';
import { MobileTabs } from '@/components/layout/mobile-tabs';
import { NotificationBell } from '@/components/layout/notification-bell';
import { LivesDisplay } from '@/components/layout/lives-display';
import { Avatar } from '@/components/ui/avatar';
import { GradientText } from '@/components/ui/gradient-text';
import { ErrorBoundary } from '@/components/error-boundary';

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { isAuthenticated, user, logout } = useAuthStore();
  const [showDropdown, setShowDropdown] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !isAuthenticated) {
      router.push('/login');
    }
  }, [mounted, isAuthenticated, router]);

  function handleLogout() {
    logout();
    router.push('/login');
  }

  if (!mounted) {
    return (
      <div className="min-h-screen bg-bg-base flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-bg-base">
      {/* Header */}
      <header className="bg-surface/80 backdrop-blur-lg border-b border-surface-200 sticky top-0 z-50">
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo + 18+ */}
            <Link href="/dashboard" className="flex items-center gap-2">
              <GradientText as="span" className="text-xl font-bold font-heading">
                SkillWin
              </GradientText>
              <span className="text-[10px] font-bold bg-warning/20 text-warning px-1.5 py-0.5 rounded">
                18+
              </span>
            </Link>

            {/* Right side: Lives, Notifications, User */}
            <div className="flex items-center gap-3">
              <LivesDisplay />
              <NotificationBell />

              {/* User Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setShowDropdown(!showDropdown)}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-surface-200/60 transition-colors"
                >
                  <Avatar
                    src={user?.avatarUrl}
                    name={user?.displayName || user?.username || ''}
                    size="sm"
                  />
                  <span className="text-sm font-medium text-slate-300 hidden sm:block max-w-[120px] truncate">
                    {user?.displayName || user?.username || 'User'}
                  </span>
                  <ChevronDown className="w-4 h-4 text-slate-500 hidden sm:block" />
                </button>

                <AnimatePresence>
                  {showDropdown && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setShowDropdown(false)}
                      />
                      <motion.div
                        initial={{ opacity: 0, y: -8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.96 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 mt-2 w-52 bg-surface border border-surface-200 rounded-xl shadow-glass z-20 py-1 overflow-hidden"
                      >
                        <div className="px-4 py-3 border-b border-surface-200">
                          <p className="text-sm font-semibold text-slate-100 truncate">
                            {user?.displayName || user?.username}
                          </p>
                          <p className="text-xs text-slate-400 truncate mt-0.5">
                            {user?.email}
                          </p>
                        </div>
                        <Link
                          href="/profile"
                          className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-300 hover:bg-surface-200/60 transition-colors"
                          onClick={() => setShowDropdown(false)}
                        >
                          <Settings className="w-4 h-4" />
                          Profile & Settings
                        </Link>
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-danger-400 hover:bg-danger/10 transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          Sign Out
                        </button>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Body: Sidebar + Content */}
      <div className="flex">
        <Sidebar />
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-20 md:pb-6 min-h-[calc(100vh-64px)]">
          <ErrorBoundary>
            {children}
          </ErrorBoundary>
        </main>
      </div>

      {/* Footer */}
      <footer className="hidden md:block border-t border-surface-200 bg-surface/50 py-4 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5" />
            <span>100% skill-based platform. No gambling. No RNG.</span>
          </div>
          <div className="flex items-center gap-4">
            <span>28% GST inclusive</span>
            <span>30% TDS on net winnings</span>
            <Link href="/legal" className="text-primary-400 hover:underline">
              Legal & Compliance
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tabs */}
      <MobileTabs />
    </div>
  );
}
