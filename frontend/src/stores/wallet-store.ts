'use client';

import { create } from 'zustand';
import { apiClient } from '@/lib/api-client';

interface WalletBalance {
  balance: number;
  lockedBalance: number;
  totalDeposited: number;
  totalWithdrawn: number;
  totalWon: number;
  currency: string;
}

interface Transaction {
  id: string;
  type: string;
  amount: string | number;
  status: string;
  reference: string;
  createdAt: string;
}

interface WalletState {
  wallet: WalletBalance | null;
  transactions: Transaction[];
  transactionsMeta: { total: number; page: number; totalPages: number };
  isLoading: boolean;
}

interface WalletActions {
  fetchBalance: () => Promise<void>;
  fetchTransactions: (page?: number, type?: string) => Promise<void>;
  initiateDeposit: (amount: number) => Promise<any>;
  verifyDeposit: (orderId: string, paymentId: string, signature: string) => Promise<void>;
  requestWithdrawal: (amount: number) => Promise<void>;
}

export const useWalletStore = create<WalletState & WalletActions>()((set) => ({
  wallet: null,
  transactions: [],
  transactionsMeta: { total: 0, page: 1, totalPages: 0 },
  isLoading: false,

  fetchBalance: async () => {
    try {
      const res = await apiClient.get('/wallet/balance');
      const data = res.data || res;
      set({ wallet: data as WalletBalance });
    } catch {}
  },

  fetchTransactions: async (page = 1, type?: string) => {
    set({ isLoading: true });
    try {
      let endpoint = `/wallet/transactions?page=${page}&limit=20`;
      if (type) endpoint += `&type=${type}`;
      const res = await apiClient.get(endpoint);
      const data = (res.data || res) as any;
      set({
        transactions: data.data || [],
        transactionsMeta: data.meta || { total: 0, page: 1, totalPages: 0 },
        isLoading: false,
      });
    } catch {
      set({ isLoading: false });
    }
  },

  initiateDeposit: async (amount: number) => {
    const res = await apiClient.post('/wallet/deposit', { amount });
    return res.data || res;
  },

  verifyDeposit: async (orderId: string, paymentId: string, signature: string) => {
    await apiClient.post('/wallet/deposit/verify', { orderId, paymentId, signature });
  },

  requestWithdrawal: async (amount: number) => {
    await apiClient.post('/wallet/withdraw', { amount });
  },
}));
