'use client';

import { useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  UserCheck,
  DollarSign,
  Clock,
  ShieldCheck,
  Trophy,
  ArrowRight,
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
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Spinner } from '@/components/ui/spinner';
import Link from 'next/link';

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};
const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0 },
};

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatCompact(num: number): string {
  if (num >= 100_000) {
    return new Intl.NumberFormat('en-IN', {
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(num);
  }
  return new Intl.NumberFormat('en-IN').format(num);
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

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

export default function AdminDashboardPage() {
  const {
    dashboardStats,
    revenueData,
    isLoading,
    error,
    fetchDashboardStats,
    fetchRevenueData,
    clearError,
  } = useAdminStore();

  useEffect(() => {
    fetchDashboardStats();
    fetchRevenueData(30);
  }, [fetchDashboardStats, fetchRevenueData]);

  if (isLoading && !dashboardStats) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Spinner size="lg" />
      </div>
    );
  }

  const stats = dashboardStats;

  const kpiCards = [
    {
      icon: <Users className="w-5 h-5 text-primary" />,
      label: 'Total Users',
      value: stats ? formatCompact(stats.totalUsers) : '--',
      trend: stats?.newUsersToday
        ? { value: stats.newUsersToday, positive: true }
        : undefined,
    },
    {
      icon: <UserCheck className="w-5 h-5 text-accent" />,
      label: 'Active Users',
      value: stats ? formatCompact(stats.activeUsers) : '--',
    },
    {
      icon: <DollarSign className="w-5 h-5 text-success" />,
      label: 'Revenue',
      value: stats ? formatCurrency(stats.totalRevenue) : '--',
      variant: 'gradient' as const,
    },
    {
      icon: <Clock className="w-5 h-5 text-warning" />,
      label: 'Pending Withdrawals',
      value: stats ? formatCompact(stats.pendingWithdrawals) : '--',
    },
    {
      icon: <ShieldCheck className="w-5 h-5 text-danger" />,
      label: 'Pending KYC',
      value: stats ? formatCompact(stats.pendingKyc) : '--',
    },
    {
      icon: <Trophy className="w-5 h-5 text-primary" />,
      label: 'Active Tournaments',
      value: stats ? formatCompact(stats.activeTournaments) : '--',
    },
  ];

  // Build registration chart data from revenue data (approximation from daily data)
  const registrationData = revenueData.slice(-14).map((d) => ({
    date: formatDate(d.date),
    deposits: d.deposits,
    withdrawals: d.withdrawals,
  }));

  const revenueChartData = revenueData.map((d) => ({
    date: formatDate(d.date),
    revenue: d.revenue,
    gst: d.gst,
    tds: d.tds,
  }));

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Page title */}
      <motion.div variants={item}>
        <h1 className="text-2xl font-bold text-slate-100 font-heading">
          Dashboard Overview
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Real-time platform metrics and activity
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

      {/* KPI Grid */}
      <motion.div
        variants={container}
        className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4"
      >
        {kpiCards.map((kpi) => (
          <motion.div key={kpi.label} variants={item}>
            <StatCard
              icon={kpi.icon}
              label={kpi.label}
              value={kpi.value}
              trend={kpi.trend}
              variant={kpi.variant || 'default'}
            />
          </motion.div>
        ))}
      </motion.div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Area Chart */}
        <motion.div variants={item}>
          <Card variant="default">
            <CardHeader>
              <h2 className="text-sm font-semibold text-slate-100">
                Revenue (30 Days)
              </h2>
            </CardHeader>
            <CardContent>
              {revenueChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={revenueChartData}>
                    <defs>
                      <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6366f1" stopOpacity={0.3} />
                        <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gstGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.2} />
                        <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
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
                      fill="url(#revenueGradient)"
                      name="Revenue"
                    />
                    <Area
                      type="monotone"
                      dataKey="gst"
                      stroke="#06b6d4"
                      strokeWidth={1.5}
                      fill="url(#gstGradient)"
                      name="GST"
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

        {/* Deposits vs Withdrawals Bar Chart */}
        <motion.div variants={item}>
          <Card variant="default">
            <CardHeader>
              <h2 className="text-sm font-semibold text-slate-100">
                Deposits vs Withdrawals (14 Days)
              </h2>
            </CardHeader>
            <CardContent>
              {registrationData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={registrationData} barGap={4}>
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
      </div>

      {/* Pending Actions */}
      <motion.div variants={item}>
        <Card variant="default">
          <CardHeader>
            <h2 className="text-sm font-semibold text-slate-100">
              Pending Actions
            </h2>
          </CardHeader>
          <CardContent className="space-y-2">
            <Link
              href="/admin/kyc"
              className={cn(
                'flex items-center justify-between py-3 px-4 rounded-lg transition-colors',
                'bg-surface-200/20 hover:bg-surface-200/40',
              )}
            >
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-danger/10 p-2">
                  <ShieldCheck className="w-4 h-4 text-danger-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-200">
                    KYC Verifications
                  </p>
                  <p className="text-xs text-slate-500">
                    {stats?.pendingKyc || 0} pending reviews
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-mono font-bold text-slate-100">
                  {stats?.pendingKyc || 0}
                </span>
                <ArrowRight className="w-4 h-4 text-slate-500" />
              </div>
            </Link>

            <Link
              href="/admin/finance"
              className={cn(
                'flex items-center justify-between py-3 px-4 rounded-lg transition-colors',
                'bg-surface-200/20 hover:bg-surface-200/40',
              )}
            >
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-warning/10 p-2">
                  <Clock className="w-4 h-4 text-warning" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-200">
                    Withdrawal Requests
                  </p>
                  <p className="text-xs text-slate-500">
                    {stats?.pendingWithdrawals || 0} awaiting approval
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-mono font-bold text-slate-100">
                  {stats?.pendingWithdrawals || 0}
                </span>
                <ArrowRight className="w-4 h-4 text-slate-500" />
              </div>
            </Link>

            <Link
              href="/admin/tournaments"
              className={cn(
                'flex items-center justify-between py-3 px-4 rounded-lg transition-colors',
                'bg-surface-200/20 hover:bg-surface-200/40',
              )}
            >
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-primary/10 p-2">
                  <Trophy className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-200">
                    Active Tournaments
                  </p>
                  <p className="text-xs text-slate-500">
                    {stats?.activeTournaments || 0} currently running
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-mono font-bold text-slate-100">
                  {stats?.activeTournaments || 0}
                </span>
                <ArrowRight className="w-4 h-4 text-slate-500" />
              </div>
            </Link>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
