'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  Eye,
  ChevronLeft,
  ChevronRight,
  Home,
  Landmark,
  MapPin,
} from 'lucide-react';
import Link from 'next/link';
import { apiClient } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import { Table, Thead, Tbody, Tr, Th, Td } from '@/components/ui/table';

// ---------------------------------------------------------------------------
// Animation variants (matches admin dashboard pattern)
// ---------------------------------------------------------------------------
const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};
const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0 },
};

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
type PropertyType = 'apartment' | 'house' | 'plot' | 'commercial';
type PropertyStatus = 'available' | 'won' | 'upcoming';

interface Property {
  id: string;
  name: string;
  type: PropertyType;
  city: string;
  state: string;
  estimatedValue: number;
  status: PropertyStatus;
  tournamentName?: string;
  images?: string[];
}

interface PropertyMeta {
  total: number;
  page: number;
  totalPages: number;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const STATUS_TABS: { label: string; value: string }[] = [
  { label: 'All', value: '' },
  { label: 'Available', value: 'available' },
  { label: 'Won', value: 'won' },
  { label: 'Upcoming', value: 'upcoming' },
];

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function statusBadgeVariant(status: PropertyStatus) {
  switch (status) {
    case 'available':
      return 'success';
    case 'won':
      return 'info';
    case 'upcoming':
      return 'warning';
    default:
      return 'default';
  }
}

function typeBadgeVariant(type: PropertyType) {
  switch (type) {
    case 'apartment':
      return 'info';
    case 'house':
      return 'success';
    case 'plot':
      return 'warning';
    case 'commercial':
      return 'premium';
    default:
      return 'default';
  }
}

function typeIcon(type: PropertyType) {
  switch (type) {
    case 'apartment':
      return <Building2 className="w-3.5 h-3.5 mr-1" />;
    case 'house':
      return <Home className="w-3.5 h-3.5 mr-1" />;
    case 'commercial':
      return <Landmark className="w-3.5 h-3.5 mr-1" />;
    default:
      return <MapPin className="w-3.5 h-3.5 mr-1" />;
  }
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export default function AdminPropertiesPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [meta, setMeta] = useState<PropertyMeta>({ total: 0, page: 1, totalPages: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const fetchProperties = useCallback(async (pg: number, status: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(pg), limit: '20' });
      if (status) params.set('status', status);
      const res = await apiClient.get(`/admin/properties?${params}`);
      const data = res.data || res;
      setProperties((data as any).data || []);
      setMeta((data as any).meta || { total: 0, page: 1, totalPages: 0 });
    } catch (err: any) {
      setError(err.message || 'Failed to load properties');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProperties(page, statusFilter);
  }, [page, statusFilter, fetchProperties]);

  function handleStatusFilter(status: string) {
    setStatusFilter(status);
    setPage(1);
  }

  function clearError() {
    setError(null);
  }

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* ---- Page header ---- */}
      <motion.div variants={item}>
        <h1 className="text-2xl font-bold text-slate-100 font-heading">Property Management</h1>
        <p className="text-sm text-slate-400 mt-1">
          {meta.total > 0
            ? `${new Intl.NumberFormat('en-IN').format(meta.total)} properties in the system`
            : 'Manage platform property rewards'}
        </p>
      </motion.div>

      {/* ---- Error banner ---- */}
      {error && (
        <motion.div variants={item}>
          <div className="bg-danger/10 border border-danger/20 rounded-xl px-4 py-3 flex items-center justify-between">
            <p className="text-sm text-danger-400">{error}</p>
            <button
              onClick={clearError}
              className="text-xs text-danger-400 hover:text-danger-300 font-medium"
            >
              Dismiss
            </button>
          </div>
        </motion.div>
      )}

      {/* ---- Status Filter Tabs ---- */}
      <motion.div variants={item} className="flex gap-2 flex-wrap">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => handleStatusFilter(tab.value)}
            className={cn(
              'px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors border',
              statusFilter === tab.value
                ? 'bg-primary/15 text-primary-400 border-primary/30'
                : 'bg-surface-200/20 text-slate-400 border-surface-200 hover:bg-surface-200/40 hover:text-slate-300',
            )}
          >
            {tab.label}
          </button>
        ))}
      </motion.div>

      {/* ---- Data table ---- */}
      <motion.div variants={item}>
        <Card variant="default">
          <CardContent className="p-0">
            {isLoading && properties.length === 0 ? (
              <div className="flex items-center justify-center min-h-[300px]">
                <Spinner size="lg" />
              </div>
            ) : properties.length === 0 ? (
              <EmptyState
                icon={<Building2 className="w-10 h-10" />}
                title="No properties found"
                description={
                  statusFilter
                    ? 'Try selecting a different status filter.'
                    : 'Properties will appear here once added to the platform.'
                }
              />
            ) : (
              <Table>
                <Thead>
                  <tr>
                    <Th>Property Name</Th>
                    <Th>Type</Th>
                    <Th className="hidden md:table-cell">Location</Th>
                    <Th>Value</Th>
                    <Th>Status</Th>
                    <Th className="hidden lg:table-cell">Tournament</Th>
                    <Th className="text-right">Actions</Th>
                  </tr>
                </Thead>
                <Tbody>
                  {properties.map((property) => (
                    <Tr key={property.id}>
                      <Td>
                        <div className="flex items-center gap-3">
                          {/* Thumbnail or icon */}
                          <div className="hidden sm:flex w-10 h-10 rounded-lg bg-surface-200/40 items-center justify-center flex-shrink-0">
                            {property.images && property.images.length > 0 ? (
                              <img
                                src={property.images[0]}
                                alt=""
                                className="w-10 h-10 rounded-lg object-cover"
                              />
                            ) : (
                              typeIcon(property.type)
                            )}
                          </div>
                          <span className="font-medium text-slate-100 truncate max-w-[200px]">
                            {property.name}
                          </span>
                        </div>
                      </Td>
                      <Td>
                        <Badge variant={typeBadgeVariant(property.type)}>
                          <span className="flex items-center capitalize">
                            {property.type}
                          </span>
                        </Badge>
                      </Td>
                      <Td className="hidden md:table-cell">
                        <div className="flex items-center gap-1 text-xs text-slate-400">
                          <MapPin className="w-3 h-3 flex-shrink-0" />
                          <span className="truncate max-w-[160px]">
                            {property.city}, {property.state}
                          </span>
                        </div>
                      </Td>
                      <Td>
                        <span className="font-mono text-slate-200 text-xs">
                          {formatCurrency(property.estimatedValue)}
                        </span>
                      </Td>
                      <Td>
                        <Badge variant={statusBadgeVariant(property.status)}>
                          {property.status}
                        </Badge>
                      </Td>
                      <Td className="hidden lg:table-cell">
                        <span className="text-xs text-slate-400 truncate max-w-[150px] block">
                          {property.tournamentName || '--'}
                        </span>
                      </Td>
                      <Td className="text-right">
                        <Link
                          href={`/properties/${property.id}`}
                          className={cn(
                            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors',
                            'text-primary-400 bg-primary/10 hover:bg-primary/20 border border-primary/20',
                          )}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </Link>
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* ---- Pagination ---- */}
      {meta.totalPages > 1 && (
        <motion.div variants={item} className="flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Page {meta.page} of {meta.totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= meta.totalPages || isLoading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
