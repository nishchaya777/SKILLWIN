'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Wallet, Lock, ArrowDownToLine, Trophy,
  ArrowDownCircle, ArrowUpCircle, Swords, FileCheck, Gamepad2,
} from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { apiClient } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { Card, CardContent } from '@/components/ui/card';
import { GlassCard } from '@/components/ui/glass-card';
import { GlowButton } from '@/components/ui/glow-button';
import { GradientText } from '@/components/ui/gradient-text';
import { StatCard } from '@/components/ui/stat-card';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';

interface WalletData {
  balance: string | number;
  lockedBalance: string | number;
  totalDeposited: string | number;
  totalWithdrawn: string | number;
  totalWon: string | number;
  currency: string;
}

const container = { hidden: {}, show: { transition: { staggerChildren: 0.1 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } };

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [kycStatus, setKycStatus] = useState<string>('pending');
  const [recentGames, setRecentGames] = useState<any[]>([]);
  const [upcomingTournament, setUpcomingTournament] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        const [walletRes, kycRes, gamesRes, tournRes] = await Promise.allSettled([
          apiClient.get('/wallet/balance'),
          apiClient.get('/kyc/status'),
          apiClient.get('/games/history?page=1&limit=3'),
          apiClient.get('/tournaments?status=registration&limit=1'),
        ]);

        if (walletRes.status === 'fulfilled') {
          setWallet((walletRes.value.data || walletRes.value) as WalletData);
        }
        if (kycRes.status === 'fulfilled') {
          const d = (kycRes.value.data || kycRes.value) as any;
          setKycStatus(d?.status || 'pending');
        }
        if (gamesRes.status === 'fulfilled') {
          const d = (gamesRes.value.data || gamesRes.value) as any;
          setRecentGames(d.data || []);
        }
        if (tournRes.status === 'fulfilled') {
          const d = (tournRes.value.data || tournRes.value) as any;
          const list = d.data || d || [];
          if (list.length > 0) setUpcomingTournament(list[0]);
        }
      } catch {} finally {
        setIsLoading(false);
      }
    }
    fetchDashboardData();
  }, []);

  function getKycBadgeVariant(status: string): 'success' | 'warning' | 'danger' | 'default' {
    switch (status) {
      case 'verified': return 'success';
      case 'submitted': case 'pending': return 'warning';
      case 'rejected': return 'danger';
      default: return 'default';
    }
  }

  function formatCurrency(amount: string | number) {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency', currency: 'INR', maximumFractionDigits: 2,
    }).format(num || 0);
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Spinner size="lg" />
      </div>
    );
  }

  const quickActions = [
    { href: '/wallet', icon: ArrowDownCircle, label: 'Add Money' },
    { href: '/wallet', icon: ArrowUpCircle, label: 'Withdraw' },
    { href: '/play', icon: Swords, label: 'Play Now' },
    { href: '/profile', icon: FileCheck, label: 'KYC' },
  ];

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-8"
    >
      {/* Greeting */}
      <motion.div variants={item}>
        <GradientText as="h1" className="text-3xl font-bold">
          Welcome back, {user?.displayName || user?.username || 'Player'}!
        </GradientText>
        <p className="text-slate-400 mt-1">Here&apos;s your gaming overview</p>
      </motion.div>

      {/* KYC Status Badge */}
      <motion.div variants={item} className="flex items-center gap-3">
        <span className="text-sm font-medium text-slate-400">KYC Status:</span>
        <Badge variant={getKycBadgeVariant(kycStatus)}>
          {kycStatus.charAt(0).toUpperCase() + kycStatus.slice(1)}
        </Badge>
      </motion.div>

      {/* Wallet Stat Cards */}
      <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div variants={item}>
          <StatCard
            icon={<Wallet className="w-5 h-5 text-primary" />}
            label="Available Balance"
            value={wallet ? formatCurrency(wallet.balance) : '--'}
          />
        </motion.div>
        <motion.div variants={item}>
          <StatCard
            icon={<Lock className="w-5 h-5 text-warning" />}
            label="Locked Balance"
            value={wallet ? formatCurrency(wallet.lockedBalance) : '--'}
          />
        </motion.div>
        <motion.div variants={item}>
          <StatCard
            icon={<ArrowDownToLine className="w-5 h-5 text-accent" />}
            label="Total Deposited"
            value={wallet ? formatCurrency(wallet.totalDeposited) : '--'}
          />
        </motion.div>
        <motion.div variants={item}>
          <StatCard
            icon={<Trophy className="w-5 h-5 text-success" />}
            label="Total Won"
            value={wallet ? formatCurrency(wallet.totalWon) : '--'}
            variant="gradient"
          />
        </motion.div>
      </motion.div>

      {/* Quick Actions */}
      <motion.div variants={item}>
        <Card variant="glass">
          <CardContent className="py-6">
            <h2 className="text-lg font-semibold text-slate-100 mb-4">Quick Actions</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {quickActions.map((action) => (
                <Link key={action.label} href={action.href}>
                  <GlassCard
                    hover
                    padding="sm"
                    className="flex flex-col items-center gap-2 py-4 cursor-pointer text-center"
                  >
                    <action.icon className="w-6 h-6 text-primary" />
                    <span className="text-xs font-medium text-slate-300">{action.label}</span>
                  </GlassCard>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Upcoming Tournament Banner */}
      {upcomingTournament && (
        <motion.div variants={item}>
          <Link href={`/tournaments/${upcomingTournament.id}`}>
            <Card
              variant="gradient"
              className="hover:shadow-glow-sm transition-all duration-300 cursor-pointer bg-gradient-to-r from-primary/20 via-surface to-accent/20 border-primary/30"
            >
              <CardContent className="py-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="rounded-lg bg-primary/20 p-2.5">
                      <Trophy className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-100">{upcomingTournament.name}</p>
                      <p className="text-sm text-slate-400 mt-0.5">
                        {upcomingTournament.currentParticipants || 0}/{upcomingTournament.maxParticipants} players
                        {' '}&middot;{' '}Entry: <span className="font-mono text-accent">{formatCurrency(upcomingTournament.entryFee || 0)}</span>
                      </p>
                    </div>
                  </div>
                  <GlowButton size="md">
                    Join Now
                  </GlowButton>
                </div>
              </CardContent>
            </Card>
          </Link>
        </motion.div>
      )}

      {/* Recent Games */}
      {recentGames.length > 0 && (
        <motion.div variants={item}>
          <Card>
            <CardContent className="py-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-slate-100">Recent Games</h2>
                <Link href="/games" className="text-xs text-primary-400 font-medium hover:text-primary-300 transition-colors">
                  View All
                </Link>
              </div>
              <div className="space-y-2">
                {recentGames.map((g) => {
                  const won = g.winnerId === user?.id;
                  const draw = !g.winnerId;
                  const opponent = g.player1?.id === user?.id
                    ? (g.player2?.username || 'Opponent')
                    : (g.player1?.username || 'Opponent');
                  return (
                    <div
                      key={g.id}
                      className="flex items-center justify-between py-2.5 px-4 rounded-lg bg-surface-200/30 hover:bg-surface-200/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <Gamepad2 className="w-4 h-4 text-slate-500" />
                        <span className="text-sm text-slate-300">vs {opponent}</span>
                      </div>
                      <Badge variant={won ? 'success' : draw ? 'default' : 'danger'}>
                        {won ? 'Won' : draw ? 'Draw' : 'Lost'}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </motion.div>
  );
}
