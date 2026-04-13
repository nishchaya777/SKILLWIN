'use client';

import { create } from 'zustand';
import { apiClient } from '@/lib/api-client';

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, any>;
  isRead: boolean;
  createdAt: string;
}

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  meta: { total: number; page: number; totalPages: number };
}

interface NotificationActions {
  fetchNotifications: (page?: number) => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  addFromWS: (notification: Notification) => void;
}

export const useNotificationStore = create<NotificationState & NotificationActions>()(
  (set, get) => ({
    notifications: [],
    unreadCount: 0,
    isLoading: false,
    meta: { total: 0, page: 1, totalPages: 0 },

    fetchNotifications: async (page = 1) => {
      set({ isLoading: true });
      try {
        const res = await apiClient.get(`/notifications?page=${page}&limit=20`);
        const data = res.data || res;
        set({
          notifications: (data as any).data || [],
          meta: (data as any).meta || { total: 0, page: 1, totalPages: 0 },
          isLoading: false,
        });
      } catch {
        set({ isLoading: false });
      }
    },

    fetchUnreadCount: async () => {
      try {
        const res = await apiClient.get('/notifications/unread-count');
        const data = res.data || res;
        set({ unreadCount: (data as any).count || 0 });
      } catch {
        // Silently fail
      }
    },

    markAsRead: async (id: string) => {
      try {
        await apiClient.post(`/notifications/${id}/read`);
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, isRead: true } : n,
          ),
          unreadCount: Math.max(0, state.unreadCount - 1),
        }));
      } catch {
        // Silently fail
      }
    },

    markAllAsRead: async () => {
      try {
        await apiClient.post('/notifications/read-all');
        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
          unreadCount: 0,
        }));
      } catch {
        // Silently fail
      }
    },

    addFromWS: (notification: Notification) => {
      set((state) => ({
        notifications: [notification, ...state.notifications].slice(0, 50),
        unreadCount: state.unreadCount + 1,
      }));
    },
  }),
);
