'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  Users,
  MoreVertical,
  ShieldBan,
  ShieldCheck,
  ShieldAlert,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';
import { useAdminStore } from '@/stores/admin-store';
import { cn } from '@/lib/cn';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Dropdown } from '@/components/ui/dropdown';
import { Modal } from '@/components/ui/modal';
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
type UserStatus = 'active' | 'suspended' | 'banned';

interface StatusAction {
  userId: string;
  username: string;
  newStatus: UserStatus;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const STATUS_TABS: { label: string; value: string }[] = [
  { label: 'All', value: '' },
  { label: 'Active', value: 'active' },
  { label: 'Suspended', value: 'suspended' },
  { label: 'Banned', value: 'banned' },
];

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function kycBadgeVariant(status: string) {
  switch (status) {
    case 'approved':
      return 'success';
    case 'pending':
      return 'warning';
    case 'rejected':
      return 'danger';
    default:
      return 'default';
  }
}

function statusBadgeVariant(status: UserStatus) {
  switch (status) {
    case 'active':
      return 'success';
    case 'suspended':
      return 'warning';
    case 'banned':
      return 'danger';
    default:
      return 'default';
  }
}

const STATUS_ACTION_LABELS: Record<UserStatus, string> = {
  active: 'Activate',
  suspended: 'Suspend',
  banned: 'Ban',
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export default function AdminUsersPage() {
  const {
    users,
    usersMeta,
    isLoading,
    error,
    fetchUsers,
    updateUserStatus,
    clearError,
  } = useAdminStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pendingAction, setPendingAction] = useState<StatusAction | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Debounce timer ref
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fetch on mount and when filters/page change
  useEffect(() => {
    fetchUsers(page, search || undefined, statusFilter || undefined);
  }, [page, statusFilter, fetchUsers]); // eslint-disable-line react-hooks/exhaustive-deps

  // Debounced search
  const handleSearchChange = useCallback(
    (value: string) => {
      setSearch(value);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        setPage(1);
        fetchUsers(1, value || undefined, statusFilter || undefined);
      }, 300);
    },
    [fetchUsers, statusFilter],
  );

  // Status filter change resets to page 1
  function handleStatusFilter(status: string) {
    setStatusFilter(status);
    setPage(1);
  }

  // Confirm status change
  async function confirmStatusChange() {
    if (!pendingAction) return;
    setActionLoading(true);
    try {
      await updateUserStatus(pendingAction.userId, pendingAction.newStatus);
      setPendingAction(null);
    } catch {
      // Error is surfaced via the store
    } finally {
      setActionLoading(false);
    }
  }

  // Build dropdown actions for a user row
  function getRowActions(user: { id: string; username: string; status: UserStatus }) {
    const actions: { label: string; onClick: () => void; icon?: React.ReactNode; danger?: boolean }[] = [];

    if (user.status !== 'active') {
      actions.push({
        label: 'Activate',
        icon: <ShieldCheck className="w-4 h-4" />,
        onClick: () =>
          setPendingAction({ userId: user.id, username: user.username, newStatus: 'active' }),
      });
    }
    if (user.status !== 'suspended') {
      actions.push({
        label: 'Suspend',
        icon: <ShieldAlert className="w-4 h-4" />,
        onClick: () =>
          setPendingAction({ userId: user.id, username: user.username, newStatus: 'suspended' }),
      });
    }
    if (user.status !== 'banned') {
      actions.push({
        label: 'Ban',
        icon: <ShieldBan className="w-4 h-4" />,
        danger: true,
        onClick: () =>
          setPendingAction({ userId: user.id, username: user.username, newStatus: 'banned' }),
      });
    }

    return actions;
  }

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* ---- Page header ---- */}
      <motion.div variants={item}>
        <h1 className="text-2xl font-bold text-slate-100 font-heading">User Management</h1>
        <p className="text-sm text-slate-400 mt-1">
          {usersMeta.total > 0
            ? `${new Intl.NumberFormat('en-IN').format(usersMeta.total)} registered users`
            : 'Manage platform users'}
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

      {/* ---- Search + Status Filters ---- */}
      <motion.div variants={item} className="flex flex-col sm:flex-row gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
          <Input
            placeholder="Search by name, email or phone..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Status pills */}
        <div className="flex gap-2 flex-wrap">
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
        </div>
      </motion.div>

      {/* ---- Data table ---- */}
      <motion.div variants={item}>
        <Card variant="default">
          <CardContent className="p-0">
            {isLoading && users.length === 0 ? (
              <div className="flex items-center justify-center min-h-[300px]">
                <Spinner size="lg" />
              </div>
            ) : users.length === 0 ? (
              <EmptyState
                icon={<Users className="w-10 h-10" />}
                title="No users found"
                description={
                  search || statusFilter
                    ? 'Try adjusting your search or filters.'
                    : 'Users will appear here once they register.'
                }
              />
            ) : (
              <Table>
                <Thead>
                  <tr>
                    <Th>Username</Th>
                    <Th>Email</Th>
                    <Th className="hidden md:table-cell">Phone</Th>
                    <Th>KYC</Th>
                    <Th>Status</Th>
                    <Th className="hidden lg:table-cell">Balance</Th>
                    <Th className="hidden lg:table-cell">Games</Th>
                    <Th className="hidden sm:table-cell">Joined</Th>
                    <Th className="text-right">Actions</Th>
                  </tr>
                </Thead>
                <Tbody>
                  {users.map((user) => (
                    <Tr key={user.id}>
                      <Td>
                        <span className="font-medium text-slate-100">{user.username}</span>
                      </Td>
                      <Td>
                        <span className="text-slate-300 text-xs">{user.email}</span>
                      </Td>
                      <Td className="hidden md:table-cell">
                        <span className="text-slate-400 text-xs">{user.phone || '--'}</span>
                      </Td>
                      <Td>
                        <Badge variant={kycBadgeVariant(user.kycStatus)}>
                          {user.kycStatus}
                        </Badge>
                      </Td>
                      <Td>
                        <Badge variant={statusBadgeVariant(user.status)}>
                          {user.status}
                        </Badge>
                      </Td>
                      <Td className="hidden lg:table-cell">
                        <span className="font-mono text-slate-200 text-xs">
                          {formatCurrency(user.balance)}
                        </span>
                      </Td>
                      <Td className="hidden lg:table-cell">
                        <span className="font-mono text-slate-300 text-xs">
                          {new Intl.NumberFormat('en-IN').format(user.gamesPlayed)}
                        </span>
                      </Td>
                      <Td className="hidden sm:table-cell">
                        <span className="text-slate-400 text-xs">{formatDate(user.createdAt)}</span>
                      </Td>
                      <Td className="text-right">
                        <Dropdown
                          align="right"
                          trigger={
                            <button
                              className="p-1.5 rounded-lg hover:bg-surface-200/40 transition-colors text-slate-400 hover:text-slate-200"
                              aria-label={`Actions for ${user.username}`}
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>
                          }
                          items={getRowActions(user)}
                        />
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
      {usersMeta.totalPages > 1 && (
        <motion.div variants={item} className="flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Page {usersMeta.page} of {usersMeta.totalPages}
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
              disabled={page >= usersMeta.totalPages || isLoading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </motion.div>
      )}

      {/* ---- Confirmation Modal ---- */}
      <Modal
        isOpen={!!pendingAction}
        onClose={() => setPendingAction(null)}
        title="Confirm Status Change"
        size="sm"
      >
        {pendingAction && (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-warning/10 p-2 mt-0.5">
                <AlertTriangle className="w-5 h-5 text-warning" />
              </div>
              <div>
                <p className="text-sm text-slate-200">
                  Are you sure you want to{' '}
                  <span className="font-semibold text-slate-100">
                    {STATUS_ACTION_LABELS[pendingAction.newStatus].toLowerCase()}
                  </span>{' '}
                  user{' '}
                  <span className="font-semibold text-slate-100">
                    {pendingAction.username}
                  </span>
                  ?
                </p>
                {pendingAction.newStatus === 'banned' && (
                  <p className="text-xs text-slate-400 mt-1">
                    This will permanently restrict the user from accessing the platform.
                  </p>
                )}
                {pendingAction.newStatus === 'suspended' && (
                  <p className="text-xs text-slate-400 mt-1">
                    The user will be temporarily unable to play games or make transactions.
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPendingAction(null)}
                disabled={actionLoading}
              >
                Cancel
              </Button>
              <Button
                variant={pendingAction.newStatus === 'banned' ? 'danger' : 'primary'}
                size="sm"
                isLoading={actionLoading}
                onClick={confirmStatusChange}
              >
                {STATUS_ACTION_LABELS[pendingAction.newStatus]}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </motion.div>
  );
}
