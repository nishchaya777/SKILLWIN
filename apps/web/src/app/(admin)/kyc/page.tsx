'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  Eye,
  FileText,
  Camera,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAdminStore } from '@/stores/admin-store';
import { cn } from '@/lib/cn';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';
import { Input } from '@/components/ui/input';

/* ------------------------------------------------------------------ */
/*  Animation variants                                                 */
/* ------------------------------------------------------------------ */

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};
const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0 },
};

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

type KycStatus = 'pending' | 'approved' | 'rejected';

interface KycEntry {
  id: string;
  userId: string;
  username: string;
  documentType: string;
  documentUrl: string;
  selfieUrl: string;
  status: KycStatus;
  submittedAt: string;
}

/* ------------------------------------------------------------------ */
/*  Status filter tabs                                                 */
/* ------------------------------------------------------------------ */

const STATUS_TABS: { label: string; value: KycStatus | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'Approved', value: 'approved' },
  { label: 'Rejected', value: 'rejected' },
];

const STATUS_BADGE_MAP: Record<KycStatus, 'warning' | 'success' | 'danger'> = {
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
};

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateTime(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/* ------------------------------------------------------------------ */
/*  Page component                                                     */
/* ------------------------------------------------------------------ */

export default function KycPage() {
  const {
    kycQueue,
    kycMeta,
    isLoading,
    error,
    fetchKycQueue,
    approveKyc,
    rejectKyc,
    clearError,
  } = useAdminStore();

  const [activeTab, setActiveTab] = useState<KycStatus | 'all'>('all');
  const [page, setPage] = useState(1);

  // Modal state
  const [reviewEntry, setReviewEntry] = useState<KycEntry | null>(null);
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  /* ---- Fetch on filter / page change ---- */
  useEffect(() => {
    const statusFilter = activeTab === 'all' ? undefined : activeTab;
    fetchKycQueue(page, statusFilter);
  }, [fetchKycQueue, page, activeTab]);

  /* ---- Reset page when filter changes ---- */
  const handleTabChange = useCallback((tab: KycStatus | 'all') => {
    setActiveTab(tab);
    setPage(1);
  }, []);

  /* ---- Open review modal ---- */
  const openReview = useCallback((entry: KycEntry) => {
    setReviewEntry(entry);
    setShowRejectInput(false);
    setRejectReason('');
  }, []);

  /* ---- Close modal & reset ---- */
  const closeModal = useCallback(() => {
    setReviewEntry(null);
    setShowRejectInput(false);
    setRejectReason('');
    setActionLoading(false);
  }, []);

  /* ---- Approve handler ---- */
  const handleApprove = useCallback(async () => {
    if (!reviewEntry) return;
    setActionLoading(true);
    try {
      await approveKyc(reviewEntry.id);
      toast.success(`KYC for ${reviewEntry.username} approved`);
      closeModal();
    } catch {
      toast.error('Failed to approve KYC. Please try again.');
      setActionLoading(false);
    }
  }, [reviewEntry, approveKyc, closeModal]);

  /* ---- Reject handler ---- */
  const handleReject = useCallback(async () => {
    if (!reviewEntry) return;
    if (!showRejectInput) {
      setShowRejectInput(true);
      return;
    }
    if (!rejectReason.trim()) {
      toast.error('Please provide a rejection reason');
      return;
    }
    setActionLoading(true);
    try {
      await rejectKyc(reviewEntry.id, rejectReason.trim());
      toast.success(`KYC for ${reviewEntry.username} rejected`);
      closeModal();
    } catch {
      toast.error('Failed to reject KYC. Please try again.');
      setActionLoading(false);
    }
  }, [reviewEntry, showRejectInput, rejectReason, rejectKyc, closeModal]);

  /* ---- Pending count for subtitle ---- */
  const pendingCount = kycQueue.filter((e) => e.status === 'pending').length;

  /* ---------------------------------------------------------------- */
  /*  Full-page loading state                                          */
  /* ---------------------------------------------------------------- */

  if (isLoading && kycQueue.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Spinner size="lg" />
      </div>
    );
  }

  /* ---------------------------------------------------------------- */
  /*  Render                                                           */
  /* ---------------------------------------------------------------- */

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Page header */}
      <motion.div variants={item}>
        <h1 className="text-2xl font-bold text-slate-100 font-heading">
          KYC Verification
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          {pendingCount > 0
            ? `${pendingCount} verification${pendingCount !== 1 ? 's' : ''} pending review`
            : 'All verifications up to date'}
        </p>
      </motion.div>

      {/* Error banner */}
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

      {/* Filter tabs */}
      <motion.div variants={item} className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => handleTabChange(tab.value)}
            className={cn(
              'px-4 py-1.5 rounded-full text-sm font-medium transition-colors',
              activeTab === tab.value
                ? 'bg-primary text-white'
                : 'bg-surface-200/30 text-slate-400 hover:bg-surface-200/50 hover:text-slate-200',
            )}
          >
            {tab.label}
          </button>
        ))}
      </motion.div>

      {/* Data table */}
      <motion.div variants={item}>
        <Card variant="default">
          <CardContent className="p-0">
            {kycQueue.length === 0 ? (
              <EmptyState
                icon={<ShieldCheck className="w-10 h-10" />}
                title="No KYC entries found"
                description={
                  activeTab === 'all'
                    ? 'No KYC submissions have been received yet.'
                    : `No ${activeTab} KYC entries to display.`
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-surface-200">
                      <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Username
                      </th>
                      <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Document Type
                      </th>
                      <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Submitted
                      </th>
                      <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-200">
                    {kycQueue.map((entry) => (
                      <tr
                        key={entry.id}
                        className="hover:bg-surface-200/10 transition-colors"
                      >
                        <td className="px-6 py-4 text-sm font-medium text-slate-200">
                          {entry.username}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-300 capitalize">
                          {entry.documentType}
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant={STATUS_BADGE_MAP[entry.status]}>
                            {entry.status}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-400">
                          {formatDate(entry.submittedAt)}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openReview(entry)}
                          >
                            <Eye className="w-4 h-4 mr-1.5" />
                            Review
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>

          {/* Pagination */}
          {kycMeta.totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-surface-200">
              <p className="text-sm text-slate-500">
                Page{' '}
                <span className="font-mono font-medium text-slate-300">
                  {kycMeta.page}
                </span>{' '}
                of{' '}
                <span className="font-mono font-medium text-slate-300">
                  {kycMeta.totalPages}
                </span>
                <span className="hidden sm:inline">
                  {' '}
                  &middot; {kycMeta.total} total entries
                </span>
              </p>
              <div className="flex items-center gap-2">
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
                  disabled={page >= kycMeta.totalPages || isLoading}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      </motion.div>

      {/* ---- Review Modal ---- */}
      <Modal
        isOpen={!!reviewEntry}
        onClose={closeModal}
        title="KYC Review"
        size="lg"
      >
        {reviewEntry && (
          <div className="space-y-6">
            {/* User info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Username
                </p>
                <p className="text-sm font-medium text-slate-200">
                  {reviewEntry.username}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Document Type
                </p>
                <p className="text-sm font-medium text-slate-200 capitalize">
                  {reviewEntry.documentType}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Submitted
                </p>
                <p className="text-sm text-slate-300">
                  {formatDateTime(reviewEntry.submittedAt)}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Current Status
                </p>
                <Badge variant={STATUS_BADGE_MAP[reviewEntry.status]}>
                  {reviewEntry.status}
                </Badge>
              </div>
            </div>

            {/* Document previews */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Document image placeholder */}
              <div className="rounded-lg border border-surface-200 bg-surface-200/10 overflow-hidden">
                <div className="px-4 py-2 border-b border-surface-200 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-slate-400" />
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Identity Document
                  </span>
                </div>
                <div className="flex items-center justify-center h-48 bg-surface-200/5">
                  {reviewEntry.documentUrl ? (
                    <img
                      src={reviewEntry.documentUrl}
                      alt="Identity document"
                      className="max-h-full max-w-full object-contain"
                      onError={(e) => {
                        const target = e.currentTarget;
                        target.style.display = 'none';
                        const parent = target.parentElement;
                        if (parent) {
                          const fallback = document.createElement('div');
                          fallback.className =
                            'flex flex-col items-center gap-2 text-slate-500';
                          fallback.innerHTML =
                            '<svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg><span class="text-xs">Document preview unavailable</span>';
                          parent.appendChild(fallback);
                        }
                      }}
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-slate-500">
                      <FileText className="w-8 h-8" />
                      <span className="text-xs">No document uploaded</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Selfie image placeholder */}
              <div className="rounded-lg border border-surface-200 bg-surface-200/10 overflow-hidden">
                <div className="px-4 py-2 border-b border-surface-200 flex items-center gap-2">
                  <Camera className="w-4 h-4 text-slate-400" />
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Selfie Verification
                  </span>
                </div>
                <div className="flex items-center justify-center h-48 bg-surface-200/5">
                  {reviewEntry.selfieUrl ? (
                    <img
                      src={reviewEntry.selfieUrl}
                      alt="Selfie verification"
                      className="max-h-full max-w-full object-contain"
                      onError={(e) => {
                        const target = e.currentTarget;
                        target.style.display = 'none';
                        const parent = target.parentElement;
                        if (parent) {
                          const fallback = document.createElement('div');
                          fallback.className =
                            'flex flex-col items-center gap-2 text-slate-500';
                          fallback.innerHTML =
                            '<svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg><span class="text-xs">Selfie preview unavailable</span>';
                          parent.appendChild(fallback);
                        }
                      }}
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-slate-500">
                      <Camera className="w-8 h-8" />
                      <span className="text-xs">No selfie uploaded</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Rejection reason input (shown when reject is clicked) */}
            {showRejectInput && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                transition={{ duration: 0.2 }}
              >
                <Input
                  label="Rejection Reason"
                  placeholder="Provide a reason for rejecting this KYC..."
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  autoFocus
                />
              </motion.div>
            )}

            {/* Action buttons */}
            {reviewEntry.status === 'pending' && (
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-surface-200">
                <Button
                  variant="danger"
                  size="md"
                  onClick={handleReject}
                  isLoading={actionLoading && showRejectInput}
                  disabled={actionLoading}
                >
                  {showRejectInput ? 'Confirm Reject' : 'Reject'}
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleApprove}
                  isLoading={actionLoading && !showRejectInput}
                  disabled={actionLoading}
                >
                  Approve
                </Button>
              </div>
            )}

            {/* Already-decided state */}
            {reviewEntry.status !== 'pending' && (
              <div className="flex items-center justify-center py-2 border-t border-surface-200">
                <p className="text-sm text-slate-400">
                  This entry has already been{' '}
                  <span
                    className={cn(
                      'font-semibold',
                      reviewEntry.status === 'approved'
                        ? 'text-success-400'
                        : 'text-danger-400',
                    )}
                  >
                    {reviewEntry.status}
                  </span>
                  .
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </motion.div>
  );
}
