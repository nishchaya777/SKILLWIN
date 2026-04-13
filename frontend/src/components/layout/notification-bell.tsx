'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import { toast } from 'sonner';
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
        className="relative p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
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
          <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-gray-100 z-20 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
              <span className="text-sm font-semibold text-gray-900">Notifications</span>
              {unreadCount > 0 && (
                <span className="text-xs text-primary font-medium">{unreadCount} new</span>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto">
              {recent.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-gray-400">
                  No notifications yet
                </div>
              ) : (
                recent.map((n) => (
                  <div
                    key={n.id}
                    className={`px-4 py-3 border-b border-gray-50 last:border-0 ${
                      !n.isRead ? 'bg-primary-50/30' : ''
                    }`}
                  >
                    <p className="text-sm font-medium text-gray-900 truncate">{n.title}</p>
                    <p className="text-xs text-gray-500 mt-0.5 truncate">{n.body}</p>
                  </div>
                ))
              )}
            </div>

            <Link
              href="/notifications"
              onClick={() => setShowDropdown(false)}
              className="block px-4 py-2.5 text-center text-sm font-medium text-primary border-t border-gray-100 hover:bg-gray-50"
            >
              View All
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
