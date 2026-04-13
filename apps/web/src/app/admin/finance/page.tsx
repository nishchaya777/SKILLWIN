'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  IndianRupee,
  ArrowDownToLine,
  ArrowUpFromLine,
  TrendingUp,
  Receipt,
  Landmark,
  Check,
  X,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useAdminStore } from '@/stores/admin-store';
import { cn } from '@/lib/cn';
import { apiClient } from '@/lib/api-client';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { GlassCard } from '@/components/ui/glass-card';

/* ------------------------------------------------------------------ */
/*  Animation variants (same stagger pattern as dashboard)             */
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
/*  Formatters                                                         */
/* ------------------------------------------------------------------ */

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function formatRelativeDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/* ------------------------------------------------------------------ */
/*  Chart tooltip theme (matches dashboard exactly)                    */
/* ------------------------------------------------------------------ */

const chartTooltipStyle = {
  contentStyle: {
    backgroundColor: '#1e293b',
    border: '1px solid #334155',
    borderRadius: '8px',
    fontSize: '12px',
    color: '#e2e8f0',
  },
  itemStyle: { color: '#e2e8f0' },
  labelStyle: { color: '#94a3b8', fontWeight: 600 },
};

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface PendingWithdrawal {
  id: string;
  userId: string;
  username: string;
  amount: number;
  requestedAt: string;
  status: string;
}

type TimeRange = 7 | 14 | 30 | 90;

const TIME_RANGES: { label: string; days: TimeRange }[] = [
  { label: '7 Days', days: 7 },
  { label: '14 Days', days: 14 },
  { label: '30 Days', days: 30 },
  { label: '90 Days', days: 90 },
];

/* ------------------------------------------------------------------ */
/*  Page Component                                                     */
/* ------------------------------------------------------------------ */

export default function AdminFinancePage() {
  const {
    revenueData,
    isLoading,
    error,
    fetchRevenueData,
    clearError,
  } = useAdminStore();

  const [selectedRange, setSelectedRange] = useState<TimeRange>(30);
  const [withdrawals, setWithdrawals] = useState<PendingWithdrawal[]>([]);
  const [withdrawalsLoading, setWithdrawalsLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  /* ---- Data fetching ---- */

  useEffect(() => {
    fetchRevenueData(selectedRange);
  }, [selectedRange, fetchRevenueData]);

  const fetchWithdrawals = useCallback(async () => {
    setWithdrawalsLoading(true);
    try {
      const res = await apiClient.get('/admin/withdrawals?status=pending');
      const data = res.data || res;
      setWithdrawals((data as any).data || (data as any) || []);
    } catch {
      // Withdrawal fetch errors are non-critical; table will show empty state
    } finally {
      setWithdrawalsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWithdrawals();
  }, [fetchWithdrawals]);

  /* ---- Withdrawal actions ---- */

  const handleApprove = useCallback(
    async (id: string) => {
      setActionLoadingId(id);
      try {
        await apiClient.post(`/admin/withdrawals/${id}/approve`);
        setWithdrawals((prev) => prev.filter((w) => w.id !== id));
      } catch {
        // Will be surfaced via admin store error or toast
      } finally {
        setActionLoadingId(null);
      }
    },
    [],
  );

  const handleReject = useCallback(
    async (id: string) => {
      setActionLoadingId(id);
      try {
        await apiClient.post(`/admin/withdrawals/${id}/reject`);
        setWithdrawals((prev) => prev.filter((w) => w.id !== id));
      } catch {
        // Will be surfaced via admin store error or toast
      } finally {
        setActionLoadingId(null);
      }
    },
    [],
  );

  /* ---- Computed KPIs ---- */

  const kpis = useMemo(() => {
    const totalRevenue = revenueData.reduce((sum, d) => sum + d.revenue, 0);
    const totalDeposits = revenueData.reduce((sum, d) => sum + d.deposits, 0);
    const totalWithdrawals = revenueData.reduce((sum, d) => sum + d.withdrawals, 0);
    const netRevenue = totalRevenue - totalWithdrawals;
    const totalGst = revenueData.reduce((sum, d) => sum + d.gst, 0);
    const totalTds = revenueData.reduce((sum, d) => sum + d.tds, 0);

    return { totalRevenue, totalDeposits, totalWithdrawals, netRevenue, totalGst, totalTds };
  }, [revenueData]);

  /* ---- Chart data transforms ---- */

  const revenueTrendData = useMemo(
    () =>
      revenueData.map((d) => ({
        date: formatDate(d.date),
        revenue: d.revenue,
        deposits: d.deposits,
      })),
    [revenueData],
  );

  const depositsVsWithdrawalsData = useMemo(
    () =>
      revenueData.map((d) => ({
        date: formatDate(d.date),
        deposits: d.deposits,
        withdrawals: d.withdrawals,
      })),
    [revenueData],
  );

  const gstTdsData = useMemo(
    () =>
      revenueData.map((d) => ({
        date: formatDate(d.date),
        gst: d.gst,
        tds: d.tds,
      })),
    [revenueData],
  );

  /* ---- KPI card definitions ---- */

  const kpiCards = [
    {
      icon: <IndianRupee className="w-5 h-5 text-primary" />,
      label: 'Total Revenue',
      value: formatCurrency(kpis.totalRevenue),
      variant: 'gradient' as const,
    },
    {
      icon: <ArrowDownToLine className="w-5 h-5 text-success" />,
      label: 'Total Deposits',
      value: formatCurrency(kpis.totalDeposits),
    },
    {
      icon: <ArrowUpFromLine className="w-5 h-5 text-warning" />,
      label: 'Total Withdrawals',
      value: formatCurrency(kpis.totalWithdrawals),
    },
    {
      icon: <TrendingUp className="w-5 h-5 text-accent" />,
      label: 'Net Revenue',
      value: formatCurrency(kpis.netRevenue),
    },
  ];

  /* ---- Loading state ---- */

  if (isLoading && revenueData.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Spinner size="lg" />
      </div>
    );
  }

  /* ---- Render ---- */

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Page header */}
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 font-heading">
            Finance &amp; Revenue
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Platform financial overview
          </p>
        </div>

        {/* Time range selector */}
        <div className="flex items-center gap-1 bg-surface rounded-lg border border-surface-200 p-1">
          {TIME_RANGES.map((range) => (
            <button
              key={range.days}
              onClick={() => setSelectedRange(range.days)}
              className={cn(
                'px-3 py-1.5 text-xs font-semibold rounded-md transition-all duration-200',
                selectedRange === range.days
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-surface-200/40',
              )}
            >
              {range.label}
            </button>
          ))}
        </div>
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

      {/* KPI StatCards row */}
      <motion.div
        variants={container}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {kpiCards.map((kpi) => (
          <motion.div key={kpi.label} variants={item}>
            <StatCard
              icon={kpi.icon}
              label={kpi.label}
              value={kpi.value}
              variant={kpi.variant || 'default'}
            />
          </motion.div>
        ))}
      </motion.div>

      {/* GST & TDS Summary */}
      <motion.div variants={item}>
        <GlassCard padding="none">
          <div className="px-6 py-4 border-b border-surface-200">
            <h2 className="text-sm font-semibold text-slate-100">
              Tax Summary
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-surface-200">
            <div className="px-6 py-5 flex items-center gap-4">
              <div className="rounded-lg bg-warning/10 p-3">
                <Receipt className="w-5 h-5 text-warning" />
              </div>
              <div>
                <p className="text-xs text-slate-400 uppercase tracking-wide">
                  GST Collected (28%)
                </p>
                <p className="font-mono text-xl font-bold text-slate-100 mt-0.5">
                  {formatCurrency(kpis.totalGst)}
                </p>
              </div>
            </div>
            <div className="px-6 py-5 flex items-center gap-4">
              <div className="rounded-lg bg-danger/10 p-3">
                <Landmark className="w-5 h-5 text-danger" />
              </div>
              <div>
                <p className="text-xs text-slate-400 uppercase tracking-wide">
                  TDS Deducted (30%)
                </p>
                <p className="font-mono text-xl font-bold text-slate-100 mt-0.5">
                  {formatCurrency(kpis.totalTds)}
                </p>
              </div>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Revenue Trend Chart */}
      <motion.div variants={item}>
        <Card variant="default">
          <CardHeader>
            <h2 className="text-sm font-semibold text-slate-100">
              Revenue Trend ({selectedRange} Days)
            </h2>
          </CardHeader>
          <CardContent>
            {revenueTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={revenueTrendData}>
                  <defs>
                    <linearGradient id="finRevenueGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="finDepositsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity={0.2} />
                      <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis
                    dataKey="date"
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) =>
                      v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)
                    }
                  />
                  <Tooltip {...chartTooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#6366f1"
                    strokeWidth={2}
                    fill="url(#finRevenueGrad)"
                    name="Revenue"
                  />
                  <Area
                    type="monotone"
                    dataKey="deposits"
                    stroke="#10b981"
                    strokeWidth={1.5}
                    fill="url(#finDepositsGrad)"
                    name="Deposits"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-sm text-slate-500">
                No revenue data available
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Two-column chart row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Deposits vs Withdrawals Bar Chart */}
        <motion.div variants={item}>
          <Card variant="default">
            <CardHeader>
              <h2 className="text-sm font-semibold text-slate-100">
                Deposits vs Withdrawals
              </h2>
            </CardHeader>
            <CardContent>
              {depositsVsWithdrawalsData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={depositsVsWithdrawalsData} barGap={4}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis
                      dataKey="date"
                      stroke="#64748b"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="#64748b"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) =>
                        v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)
                      }
                    />
                    <Tooltip {...chartTooltipStyle} />
                    <Bar
                      dataKey="deposits"
                      fill="#6366f1"
                      radius={[4, 4, 0, 0]}
                      name="Deposits"
                    />
                    <Bar
                      dataKey="withdrawals"
                      fill="#06b6d4"
                      radius={[4, 4, 0, 0]}
                      name="Withdrawals"
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[300px] text-sm text-slate-500">
                  No transaction data available
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* GST / TDS Breakdown Chart */}
        <motion.div variants={item}>
          <Card variant="default">
            <CardHeader>
              <h2 className="text-sm font-semibold text-slate-100">
                GST &amp; TDS Breakdown
              </h2>
            </CardHeader>
            <CardContent>
              {gstTdsData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={gstTdsData}>
                    <defs>
                      <linearGradient id="finGstGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="finTdsGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis
                      dataKey="date"
                      stroke="#64748b"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="#64748b"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) =>
                        v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)
                      }
                    />
                    <Tooltip {...chartTooltipStyle} />
                    <Area
                      type="monotone"
                      dataKey="gst"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      fill="url(#finGstGrad)"
                      name="GST (28%)"
                    />
                    <Area
                      type="monotone"
                      dataKey="tds"
                      stroke="#f43f5e"
                      strokeWidth={2}
                      fill="url(#finTdsGrad)"
                      name="TDS (30%)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[300px] text-sm text-slate-500">
                  No tax data available
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Pending Withdrawals Table */}
      <motion.div variants={item}>
        <Card variant="default">
          <CardHeader className="flex flex-row items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-100">
              Pending Withdrawals
            </h2>
            {withdrawals.length > 0 && (
              <Badge variant="warning">{withdrawals.length} pending</Badge>
            )}
          </CardHeader>
          <CardContent className="p-0">
            {withdrawalsLoading ? (
              <div className="flex items-center justify-center py-12">
                <Spinner size="md" />
              </div>
            ) : withdrawals.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-sm text-slate-500">
                <ArrowUpFromLine className="w-8 h-8 text-slate-600 mb-2" />
                No pending withdrawal requests
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-surface-200">
                      <th className="px-6 py-3 text-[0.7rem] font-semibold text-slate-400 uppercase tracking-wider">
                        Username
                      </th>
                      <th className="px-6 py-3 text-[0.7rem] font-semibold text-slate-400 uppercase tracking-wider">
                        Amount
                      </th>
                      <th className="px-6 py-3 text-[0.7rem] font-semibold text-slate-400 uppercase tracking-wider">
                        Requested
                      </th>
                      <th className="px-6 py-3 text-[0.7rem] font-semibold text-slate-400 uppercase tracking-wider text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-200">
                    {withdrawals.map((w) => (
                      <tr
                        key={w.id}
                        className="hover:bg-surface-200/20 transition-colors"
                      >
                        <td className="px-6 py-3.5">
                          <span className="text-sm font-medium text-slate-200">
                            {w.username}
                          </span>
                        </td>
                        <td className="px-6 py-3.5">
                          <span className="text-sm font-mono font-semibold text-slate-100">
                            {formatCurrency(w.amount)}
                          </span>
                        </td>
                        <td className="px-6 py-3.5">
                          <span className="text-sm text-slate-400">
                            {formatRelativeDate(w.requestedAt)}
                          </span>
                        </td>
                        <td className="px-6 py-3.5">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="primary"
                              size="sm"
                              isLoading={actionLoadingId === w.id}
                              disabled={actionLoadingId !== null}
                              onClick={() => handleApprove(w.id)}
                            >
                              <Check className="w-3.5 h-3.5 mr-1" />
                              Approve
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              isLoading={actionLoadingId === w.id}
                              disabled={actionLoadingId !== null}
                              onClick={() => handleReject(w.id)}
                            >
                              <X className="w-3.5 h-3.5 mr-1" />
                              Reject
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
