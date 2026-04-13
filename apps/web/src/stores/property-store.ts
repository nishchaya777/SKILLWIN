'use client';

import { create } from 'zustand';
import { apiClient } from '@/lib/api-client';

export interface Property {
  id: string;
  name: string;
  description: string;
  type: 'apartment' | 'house' | 'plot' | 'commercial';
  city: string;
  state: string;
  estimatedValue: number;
  images: string[];
  status: 'available' | 'won' | 'upcoming';
  tournamentId?: string;
  tournamentName?: string;
  winnerId?: string;
  winnerUsername?: string;
  wonAt?: string;
  features: string[];
  area: string;
  bedrooms?: number;
  bathrooms?: number;
}

interface PropertyFilters {
  status?: string;
  type?: string;
  city?: string;
}

interface PropertyMeta {
  total: number;
  page: number;
  totalPages: number;
}

interface PropertyState {
  properties: Property[];
  currentProperty: Property | null;
  isLoading: boolean;
  error: string | null;
  filters: PropertyFilters;
  meta: PropertyMeta;
}

interface PropertyActions {
  fetchProperties: (page?: number) => Promise<void>;
  fetchPropertyById: (id: string) => Promise<void>;
  setFilters: (filters: Partial<PropertyFilters>) => void;
  clearError: () => void;
  clearCurrentProperty: () => void;
}

export const usePropertyStore = create<PropertyState & PropertyActions>()((set, get) => ({
  properties: [],
  currentProperty: null,
  isLoading: false,
  error: null,
  filters: {},
  meta: { total: 0, page: 1, totalPages: 0 },

  fetchProperties: async (page = 1) => {
    set({ isLoading: true, error: null });
    try {
      const { filters } = get();
      const params = new URLSearchParams({ page: String(page), limit: '12' });
      if (filters.status) params.set('status', filters.status);
      if (filters.type) params.set('type', filters.type);
      if (filters.city) params.set('city', filters.city);

      const res = await apiClient.get(`/properties?${params}`);
      const data = res.data || res;
      set({
        properties: (data as any).data || [],
        meta: (data as any).meta || { total: 0, page: 1, totalPages: 0 },
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  fetchPropertyById: async (id: string) => {
    set({ isLoading: true, error: null, currentProperty: null });
    try {
      const res = await apiClient.get(`/properties/${id}`);
      const data = res.data || res;
      set({
        currentProperty: data as Property,
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  setFilters: (newFilters) => {
    set((state) => ({
      filters: { ...state.filters, ...newFilters },
    }));
  },

  clearError: () => set({ error: null }),

  clearCurrentProperty: () => set({ currentProperty: null }),
}));
