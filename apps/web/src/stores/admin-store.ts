'use client';

import { create } from 'zustand';
import { apiClient } from '@/lib/api-client';

interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  totalRevenue: number;
  pendingWithdrawals: number;
  pendingKyc: number;
  activeTournaments: number;
  totalGamesPlayed: number;
  newUsersToday: number;
}

interface AdminUser {
  id: string;
  username: string;
  email: string;
  phone: string;
  kycStatus: string;
  status: 'active' | 'suspended' | 'banned';
  balance: number;
  gamesPlayed: number;
  createdAt: string;
}

interface KycEntry {
  id: string;
  userId: string;
  username: string;
  documentType: string;
  documentUrl: string;
  selfieUrl: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
}

interface RevenueData {
  date: string;
  revenue: number;
  deposits: number;
  withdrawals: number;
  gst: number;
  tds: number;
}

interface AdminState {
  dashboardStats: DashboardStats | null;
  users: AdminUser[];
  usersMeta: { total: number; page: number; totalPages: number };
  kycQueue: KycEntry[];
  kycMeta: { total: number; page: number; totalPages: number };
  revenueData: RevenueData[];
  isLoading: boolean;
  error: string | null;
}

interface AdminActions {
  fetchDashboardStats: () => Promise<void>;
  fetchUsers: (page?: number, search?: string, status?: string) => Promise<void>;
  updateUserStatus: (userId: string, status: 'active' | 'suspended' | 'banned') => Promise<void>;
  fetchKycQueue: (page?: number, status?: string) => Promise<void>;
  approveKyc: (id: string) => Promise<void>;
  rejectKyc: (id: string, reason: string) => Promise<void>;
  fetchRevenueData: (days?: number) => Promise<void>;
  clearError: () => void;
}

export const useAdminStore = create<AdminState & AdminActions>()((set, get) => ({
  dashboardStats: null,
  users: [],
  usersMeta: { total: 0, page: 1, totalPages: 0 },
  kycQueue: [],
  kycMeta: { total: 0, page: 1, totalPages: 0 },
  revenueData: [],
  isLoading: false,
  error: null,

  fetchDashboardStats: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await apiClient.get('/admin/dashboard');
      const data = res.data || res;
      set({
        dashboardStats: {
          totalUsers: Number((data as any).totalUsers || 0),
          activeUsers: Number((data as any).activeUsers || 0),
          totalRevenue: Number((data as any).totalRevenue || 0),
          pendingWithdrawals: Number((data as any).pendingWithdrawals || 0),
          pendingKyc: Number((data as any).pendingKyc || 0),
          activeTournaments: Number((data as any).activeTournaments || 0),
          totalGamesPlayed: Number((data as any).totalGamesPlayed || 0),
          newUsersToday: Number((data as any).newUsersToday || 0),
        },
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  fetchUsers: async (page = 1, search?: string, status?: string) => {
    set({ isLoading: true, error: null });
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      const res = await apiClient.get(`/admin/users?${params}`);
      const data = res.data || res;
      set({
        users: (data as any).data || [],
        usersMeta: (data as any).meta || { total: 0, page: 1, totalPages: 0 },
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  updateUserStatus: async (userId: string, status: 'active' | 'suspended' | 'banned') => {
    set({ isLoading: true, error: null });
    try {
      await apiClient.patch(`/admin/users/${userId}/status`, { status });
      // Update the user in local state without refetching
      const { users } = get();
      set({
        users: users.map((u) =>
          u.id === userId ? { ...u, status } : u,
        ),
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  fetchKycQueue: async (page = 1, status?: string) => {
    set({ isLoading: true, error: null });
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (status) params.set('status', status);
      const res = await apiClient.get(`/admin/kyc?${params}`);
      const data = res.data || res;
      set({
        kycQueue: (data as any).data || [],
        kycMeta: (data as any).meta || { total: 0, page: 1, totalPages: 0 },
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  approveKyc: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      await apiClient.post(`/admin/kyc/${id}/approve`);
      // Update the entry in local state
      const { kycQueue } = get();
      set({
        kycQueue: kycQueue.map((entry) =>
          entry.id === id ? { ...entry, status: 'approved' as const } : entry,
        ),
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  rejectKyc: async (id: string, reason: string) => {
    set({ isLoading: true, error: null });
    try {
      await apiClient.post(`/admin/kyc/${id}/reject`, { reason });
      // Update the entry in local state
      const { kycQueue } = get();
      set({
        kycQueue: kycQueue.map((entry) =>
          entry.id === id ? { ...entry, status: 'rejected' as const } : entry,
        ),
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  fetchRevenueData: async (days = 30) => {
    set({ isLoading: true, error: null });
    try {
      const res = await apiClient.get(`/admin/revenue?days=${days}`);
      const data = res.data || res;
      const raw: any[] = (data as any).data || (data as any) || [];
      set({
        revenueData: raw.map((d: any) => ({
          date: d.date || '',
          revenue: Number(d.revenue || 0),
          deposits: Number(d.deposits || 0),
          withdrawals: Number(d.withdrawals || 0),
          gst: Number(d.gst || 0),
          tds: Number(d.tds || 0),
        })),
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  clearError: () => set({ error: null }),
}));
