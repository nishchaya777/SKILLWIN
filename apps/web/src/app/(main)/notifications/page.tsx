'use client';

import { useEffect } from 'react';
import { BellRing, CheckCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNotificationStore } from '@/stores/notification-store';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Spinner } from '@/components/ui/spinner';
import { GradientText } from '@/components/ui/gradient-text';

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-IN');
}

const stagger = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.06 },
  },
};

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: 'easeOut' },
  },
};

export default function NotificationsPage() {
  const {
    notifications, unreadCount, isLoading, meta,
    fetchNotifications, markAsRead, markAllAsRead,
  } = useNotificationStore();

  useEffect(() => {
    fetchNotifications(1);
  }, [fetchNotifications]);

  return (
    <div className="space-y-6 max-w-2xl">
      <motion.div
        className="flex items-center justify-between"
        variants={fadeUp}
        initial="hidden"
        animate="visible"
      >
        <GradientText as="h1" className="text-2xl font-bold">
          Notifications
        </GradientText>
        {unreadCount > 0 && (
          <Button variant="ghost" onClick={markAllAsRead} size="sm">
            <CheckCheck className="w-4 h-4 mr-1.5" />
            Mark all as read
          </Button>
        )}
      </motion.div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : notifications.length === 0 ? (
        <motion.div
          className="bg-surface border border-surface-200 rounded-xl"
          variants={fadeUp}
          initial="hidden"
          animate="visible"
        >
          <div className="px-6 py-4">
            <EmptyState
              icon={<BellRing className="w-12 h-12" />}
              title="No notifications"
              description="You're all caught up!"
            />
          </div>
        </motion.div>
      ) : (
        <motion.div
          className="space-y-2"
          variants={stagger}
          initial="hidden"
          animate="visible"
        >
          {notifications.map((n) => (
            <motion.div
              key={n.id}
              variants={fadeUp}
              className={cn(
                'bg-surface border border-surface-200 rounded-xl',
                'cursor-pointer transition-all duration-200',
                'hover:border-surface-200/80 hover:bg-surface-200/20',
                !n.isRead && 'border-l-2 border-l-primary',
              )}
            >
              <div className="px-5 py-3.5">
                <div
                  className="flex items-start justify-between gap-3"
                  onClick={() => !n.isRead && markAsRead(n.id)}
                >
                  <div className="flex-1 min-w-0">
                    <p
                      className={cn(
                        'text-sm',
                        !n.isRead
                          ? 'font-semibold text-slate-100'
                          : 'font-medium text-slate-300',
                      )}
                    >
                      {n.title}
                    </p>
                    <p className="text-sm text-slate-500 mt-0.5">{n.body}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-xs text-slate-500 whitespace-nowrap">
                      {timeAgo(n.createdAt)}
                    </span>
                    {!n.isRead && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          markAsRead(n.id);
                        }}
                        className="text-xs px-2 py-1"
                      >
                        Read
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}
