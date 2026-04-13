'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/cn';
import { useNotificationStore } from '@/stores/notification-store';
import { useAuthStore } from '@/stores/auth-store';
import { socketManager } from '@/lib/socket-manager';

export function NotificationBell() {
  const { unreadCount, notifications, fetchNotifications, fetchUnreadCount, addFromWS } =
    useNotificationStore();
  const { accessToken } = useAuthStore();
  const [showDropdown, setShowDropdown] = useState(false);
  const connectedRef = useRef(false);

  useEffect(() => {
    fetchUnreadCount();
  }, [fetchUnreadCount]);

  // Connect to /notifications WS namespace for real-time push
  useEffect(() => {
    if (!accessToken || connectedRef.current) return;

    const socket = socketManager.connect('/notifications', accessToken);
    connectedRef.current = true;

    socket.on('notification', (data: any) => {
      addFromWS({
        id: data.id,
        type: data.type,
        title: data.title,
        body: data.body,
        data: data.data || {},
        isRead: false,
        createdAt: data.createdAt || new Date().toISOString(),
      });
      toast(data.title, { description: data.body });
    });

    return () => {
      socketManager.disconnect('/notifications');
      connectedRef.current = false;
    };
  }, [accessToken, addFromWS]);

  function handleOpen() {
    if (!showDropdown) {
      fetchNotifications(1);
    }
    setShowDropdown(!showDropdown);
  }

  const recent = notifications.slice(0, 5);

  return (
    <div className="relative">
      <button
        onClick={handleOpen}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
        className={cn(
          'relative p-2 rounded-lg transition-colors',
          'text-slate-400 hover:bg-surface-200/30 hover:text-slate-200',
        )}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center w-4.5 h-4.5 min-w-[18px] px-1 bg-danger text-white text-[10px] font-bold rounded-full">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {showDropdown && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setShowDropdown(false)} />
          <div
            className={cn(
              'absolute right-0 mt-2 w-80 rounded-xl overflow-hidden z-20',
              'bg-surface border border-surface-200 shadow-glass',
            )}
          >
            <div className="px-4 py-3 border-b border-surface-200 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-200">Notifications</span>
              {unreadCount > 0 && (
                <span className="text-xs text-primary-400 font-medium">
                  {unreadCount} new
                </span>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto">
              {recent.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-slate-500">
                  No notifications yet
                </div>
              ) : (
                recent.map((n) => (
                  <div
                    key={n.id}
                    className={cn(
                      'px-4 py-3 border-b border-surface-200/50 last:border-0 transition-colors',
                      'hover:bg-surface-200/30',
                      !n.isRead && 'bg-primary/5',
                    )}
                  >
                    <div className="flex items-start gap-2">
                      {!n.isRead && (
                        <span className="mt-1.5 h-2 w-2 rounded-full bg-danger flex-shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-200 truncate">
                          {n.title}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5 truncate">{n.body}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <Link
              href="/notifications"
              onClick={() => setShowDropdown(false)}
              className={cn(
                'block px-4 py-2.5 text-center text-sm font-medium transition-colors',
                'text-primary-400 border-t border-surface-200 hover:bg-surface-200/30',
              )}
            >
              View All
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
