'use client';

import { create } from 'zustand';
import { apiClient } from '@/lib/api-client';

interface WalletData {
  balance: number;
  lockedBalance: number;
  totalDeposited: number;
  totalWithdrawn: number;
  totalWon: number;
  totalFeesPaid: number;
  currency: string;
}

interface Transaction {
  id: string;
  type: string;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  status: string;
  createdAt: string;
  referenceId?: string;
}

interface WalletState {
  wallet: WalletData | null;
  transactions: Transaction[];
  transactionsMeta: { total: number; page: number; totalPages: number };
  isLoading: boolean;
  error: string | null;
}

interface WalletActions {
  fetchBalance: () => Promise<void>;
  fetchTransactions: (page?: number, limit?: number, type?: string) => Promise<void>;
  initiateDeposit: (amount: number) => Promise<any>;
  verifyDeposit: (orderId: string, paymentId: string, signature: string) => Promise<void>;
  requestWithdrawal: (amount: number) => Promise<void>;
  clearError: () => void;
}

export const useWalletStore = create<WalletState & WalletActions>()((set) => ({
  wallet: null,
  transactions: [],
  transactionsMeta: { total: 0, page: 1, totalPages: 0 },
  isLoading: false,
  error: null,

  fetchBalance: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await apiClient.get('/wallet/balance');
      const data = res.data || res;
      set({
        wallet: {
          balance: Number((data as any).balance || 0),
          lockedBalance: Number((data as any).lockedBalance || 0),
          totalDeposited: Number((data as any).totalDeposited || 0),
          totalWithdrawn: Number((data as any).totalWithdrawn || 0),
          totalWon: Number((data as any).totalWon || 0),
          totalFeesPaid: Number((data as any).totalFeesPaid || 0),
          currency: (data as any).currency || 'INR',
        },
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  fetchTransactions: async (page = 1, limit = 20, type?: string) => {
    set({ isLoading: true, error: null });
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (type) params.set('type', type);
      const res = await apiClient.get(`/wallet/transactions?${params}`);
      const data = res.data || res;
      set({
        transactions: (data as any).data || [],
        transactionsMeta: (data as any).meta || { total: 0, page: 1, totalPages: 0 },
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  initiateDeposit: async (amount: number) => {
    set({ isLoading: true, error: null });
    try {
      const res = await apiClient.post('/wallet/deposit', { amount });
      set({ isLoading: false });
      return res.data || res;
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  verifyDeposit: async (razorpayOrderId: string, razorpayPaymentId: string, razorpaySignature: string) => {
    set({ isLoading: true, error: null });
    try {
      await apiClient.post('/wallet/deposit/verify', {
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
      });
      set({ isLoading: false });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  requestWithdrawal: async (amount: number) => {
    set({ isLoading: true, error: null });
    try {
      await apiClient.post('/wallet/withdraw', { amount });
      set({ isLoading: false });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  clearError: () => set({ error: null }),
}));
