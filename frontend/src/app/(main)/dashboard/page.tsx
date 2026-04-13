'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowDownCircle, ArrowUpCircle, Swords, FileCheck, Trophy, Gamepad2 } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { apiClient } from '@/lib/api-client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface WalletData {
  balance: string | number;
  lockedBalance: string | number;
  totalDeposited: string | number;
  totalWithdrawn: string | number;
  totalWon: string | number;
  currency: string;
}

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

  function getKycBadgeStyle(status: string) {
    switch (status) {
      case 'verified': return 'bg-success-50 text-success-700 border-success-100';
      case 'submitted': case 'pending': return 'bg-warning-50 text-warning-700 border-warning-100';
      case 'rejected': return 'bg-danger-50 text-danger-700 border-danger-100';
      default: return 'bg-gray-50 text-gray-700 border-gray-100';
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
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {user?.displayName || user?.username || 'Player'}!
        </h1>
        <p className="text-gray-500 mt-1">Here&apos;s your gaming overview</p>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-gray-600">KYC Status:</span>
        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${getKycBadgeStyle(kycStatus)}`}>
          {kycStatus.charAt(0).toUpperCase() + kycStatus.slice(1)}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="py-5">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Available Balance</p>
            <p className="text-2xl font-bold text-gray-900 mt-2">{wallet ? formatCurrency(wallet.balance) : '--'}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-5">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Locked Balance</p>
            <p className="text-2xl font-bold text-warning mt-2">{wallet ? formatCurrency(wallet.lockedBalance) : '--'}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-5">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Deposited</p>
            <p className="text-2xl font-bold text-primary mt-2">{wallet ? formatCurrency(wallet.totalDeposited) : '--'}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-5">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Won</p>
            <p className="text-2xl font-bold text-success mt-2">{wallet ? formatCurrency(wallet.totalWon) : '--'}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="py-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Link href="/wallet" className="flex flex-col items-center gap-2 p-4 rounded-lg border border-gray-200 hover:border-primary hover:bg-primary-50 transition-colors">
              <ArrowDownCircle className="w-6 h-6 text-primary" />
              <span className="text-xs font-medium text-gray-700">Add Money</span>
            </Link>
            <Link href="/wallet" className="flex flex-col items-center gap-2 p-4 rounded-lg border border-gray-200 hover:border-primary hover:bg-primary-50 transition-colors">
              <ArrowUpCircle className="w-6 h-6 text-primary" />
              <span className="text-xs font-medium text-gray-700">Withdraw</span>
            </Link>
            <Link href="/play" className="flex flex-col items-center gap-2 p-4 rounded-lg border border-gray-200 hover:border-primary hover:bg-primary-50 transition-colors">
              <Swords className="w-6 h-6 text-primary" />
              <span className="text-xs font-medium text-gray-700">Play Now</span>
            </Link>
            <Link href="/profile" className="flex flex-col items-center gap-2 p-4 rounded-lg border border-gray-200 hover:border-primary hover:bg-primary-50 transition-colors">
              <FileCheck className="w-6 h-6 text-primary" />
              <span className="text-xs font-medium text-gray-700">KYC</span>
            </Link>
          </div>
        </CardContent>
      </Card>

      {upcomingTournament && (
        <Link href={`/tournaments/${upcomingTournament.id}`}>
          <Card className="hover:shadow-md transition-shadow cursor-pointer bg-gradient-to-r from-primary-50 to-white border-primary-100">
            <CardContent className="py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Trophy className="w-5 h-5 text-primary" />
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{upcomingTournament.name}</p>
                    <p className="text-xs text-gray-500">
                      {upcomingTournament.currentParticipants || 0}/{upcomingTournament.maxParticipants} players
                      {' '}&middot;{' '}Entry: {formatCurrency(upcomingTournament.entryFee || 0)}
                    </p>
                  </div>
                </div>
                <Badge variant="warning">Open</Badge>
              </div>
            </CardContent>
          </Card>
        </Link>
      )}

      {recentGames.length > 0 && (
        <Card>
          <CardContent className="py-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-gray-900">Recent Games</h2>
              <Link href="/games" className="text-xs text-primary font-medium hover:underline">View All</Link>
            </div>
            <div className="space-y-2">
              {recentGames.map((g) => {
                const won = g.winnerId === user?.id;
                const draw = !g.winnerId;
                const opponent = g.player1?.id === user?.id
                  ? (g.player2?.username || 'Opponent')
                  : (g.player1?.username || 'Opponent');
                return (
                  <div key={g.id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-gray-50">
                    <div className="flex items-center gap-2">
                      <Gamepad2 className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-700">vs {opponent}</span>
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
      )}
    </div>
  );
}
