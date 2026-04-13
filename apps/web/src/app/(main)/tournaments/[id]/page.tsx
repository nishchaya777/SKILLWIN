'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Trophy, Users, IndianRupee, Calendar, ChevronLeft, Crown } from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';
import { cn } from '@/lib/cn';
import { Card, CardContent } from '@/components/ui/card';
import { GlassCard } from '@/components/ui/glass-card';
import { GlowButton } from '@/components/ui/glow-button';
import { GradientText } from '@/components/ui/gradient-text';
import { StatCard } from '@/components/ui/stat-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, Thead, Tbody, Tr, Th, Td } from '@/components/ui/table';
import { Avatar } from '@/components/ui/avatar';
import { Spinner } from '@/components/ui/spinner';
import { toast } from 'sonner';

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(amount);
}

function statusVariant(status: string): 'success' | 'warning' | 'danger' | 'default' {
  const map: Record<string, 'success' | 'warning' | 'danger' | 'default'> = {
    registration: 'warning',
    active: 'success',
    completed: 'default',
    cancelled: 'danger',
  };
  return map[status] || 'default';
}

function getRankStyle(idx: number): string {
  switch (idx) {
    case 0: return 'bg-[#fbbf24]/10 border-l-2 border-l-[#fbbf24]'; // gold
    case 1: return 'bg-[#9ca3af]/10 border-l-2 border-l-[#9ca3af]'; // silver
    case 2: return 'bg-[#d97706]/10 border-l-2 border-l-[#d97706]'; // bronze
    default: return '';
  }
}

function getRankBadge(idx: number) {
  switch (idx) {
    case 0: return <Crown className="w-4 h-4 text-[#fbbf24]" />;
    case 1: return <Crown className="w-4 h-4 text-[#9ca3af]" />;
    case 2: return <Crown className="w-4 h-4 text-[#d97706]" />;
    default: return <span className="text-slate-500 font-mono text-xs">{idx + 1}</span>;
  }
}

const container = { hidden: {}, show: { transition: { staggerChildren: 0.1 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } };

export default function TournamentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const tournamentId = params.id as string;

  const [tournament, setTournament] = useState<any>(null);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [leaving, setLeaving] = useState(false);

  async function load() {
    setIsLoading(true);
    try {
      const [tRes, lbRes] = await Promise.allSettled([
        apiClient.get(`/tournaments/${tournamentId}`),
        apiClient.get(`/tournaments/${tournamentId}/leaderboard`),
      ]);
      if (tRes.status === 'fulfilled') {
        setTournament((tRes.value as any).data || tRes.value);
      }
      if (lbRes.status === 'fulfilled') {
        const d = (lbRes.value as any).data || lbRes.value;
        setLeaderboard(d.data || d || []);
      }
    } catch {} finally {
      setIsLoading(false);
    }
  }

  useEffect(() => { load(); }, [tournamentId]);

  async function handleJoin() {
    setJoining(true);
    try {
      await apiClient.post(`/tournaments/${tournamentId}/join`);
      toast.success('Joined tournament!');
      load();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setJoining(false);
    }
  }

  async function handleLeave() {
    setLeaving(true);
    try {
      await apiClient.post(`/tournaments/${tournamentId}/leave`);
      toast.success('Left tournament. Entry fee refunded.');
      load();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLeaving(false);
    }
  }

  if (isLoading) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  }

  if (!tournament) {
    return (
      <div className="text-center py-16">
        <p className="text-slate-400">Tournament not found</p>
        <Button variant="outline" className="mt-4" onClick={() => router.push('/tournaments')}>
          Back to Tournaments
        </Button>
      </div>
    );
  }

  const isRegistered = tournament.entries?.some(
    (e: any) => e.userId === user?.id,
  );
  const canJoin = tournament.status === 'registration' && !isRegistered &&
    (tournament.currentParticipants || 0) < tournament.maxParticipants;
  const canLeave = tournament.status === 'registration' && isRegistered;

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-6 max-w-3xl"
    >
      <motion.div variants={item}>
        <button
          onClick={() => router.push('/tournaments')}
          className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-300 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Tournaments
        </button>
      </motion.div>

      {/* Tournament Header with Gradient Background */}
      <motion.div variants={item}>
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-r from-primary/20 to-accent/20 px-6 py-5 border-b border-surface-200">
            <div className="flex items-start justify-between">
              <div>
                <GradientText as="h1" className="text-xl font-bold">
                  {tournament.name}
                </GradientText>
                {tournament.description && (
                  <p className="text-sm text-slate-400 mt-1">{tournament.description}</p>
                )}
              </div>
              <Badge variant={statusVariant(tournament.status)} className="text-xs">
                {tournament.status}
              </Badge>
            </div>
          </div>

          <CardContent className="py-5">
            {/* Info Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard
                icon={<IndianRupee className="w-4 h-4 text-slate-400" />}
                label="Entry Fee"
                value={formatCurrency(tournament.entryFee || 0)}
                className="p-3"
              />
              <StatCard
                icon={<Trophy className="w-4 h-4 text-warning" />}
                label="Prize Pool"
                value={formatCurrency(tournament.prizePool || 0)}
                variant="gradient"
                className="p-3"
              />
              <StatCard
                icon={<Users className="w-4 h-4 text-accent" />}
                label="Players"
                value={`${tournament.currentParticipants || 0}/${tournament.maxParticipants}`}
                className="p-3"
              />
              <StatCard
                icon={<Calendar className="w-4 h-4 text-slate-400" />}
                label="Start Date"
                value={
                  tournament.startDate
                    ? new Date(tournament.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
                    : 'TBD'
                }
                className="p-3"
              />
            </div>

            {/* Action Buttons */}
            <div className="mt-5 flex gap-2">
              {canJoin && (
                <GlowButton
                  size="lg"
                  className="flex-1"
                  onClick={handleJoin}
                  isLoading={joining}
                >
                  Join Tournament ({formatCurrency(tournament.entryFee || 0)})
                </GlowButton>
              )}
              {canLeave && (
                <Button variant="outline" className="flex-1" onClick={handleLeave} isLoading={leaving}>
                  Leave Tournament
                </Button>
              )}
              {isRegistered && tournament.status !== 'registration' && (
                <Badge variant="success" className="text-sm px-4 py-2">Registered</Badge>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Participants / Leaderboard */}
      <motion.div variants={item}>
        <Card>
          <CardContent>
            <h2 className="text-lg font-semibold text-slate-100 mb-3">Leaderboard</h2>
            {leaderboard.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">No participants yet</p>
            ) : (
              <Table>
                <Thead>
                  <Tr>
                    <Th>#</Th>
                    <Th>Player</Th>
                    <Th>Score</Th>
                    <Th>Games</Th>
                    <Th>Wins</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {leaderboard.map((entry, idx) => {
                    const isMe = entry.userId === user?.id || entry.user?.id === user?.id;
                    return (
                      <Tr
                        key={entry.id}
                        className={cn(
                          getRankStyle(idx),
                          isMe && 'ring-1 ring-primary/30',
                        )}
                      >
                        <Td className="font-bold w-12">
                          <div className="flex items-center justify-center">
                            {getRankBadge(idx)}
                          </div>
                        </Td>
                        <Td>
                          <div className="flex items-center gap-2">
                            <Avatar
                              src={entry.user?.avatarUrl}
                              name={entry.user?.username || ''}
                              size="sm"
                            />
                            <span className="font-medium text-slate-200">
                              {entry.user?.username || 'Player'}
                              {isMe && <span className="text-primary-400 ml-1">(You)</span>}
                            </span>
                          </div>
                        </Td>
                        <Td className="font-semibold font-mono text-slate-100">{entry.score || 0}</Td>
                        <Td className="font-mono">{entry.gamesPlayed || 0}</Td>
                        <Td className="font-mono">{entry.wins || 0}</Td>
                      </Tr>
                    );
                  })}
                </Tbody>
              </Table>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Rules */}
      {tournament.rules && (
        <motion.div variants={item}>
          <Card>
            <CardContent>
              <h2 className="text-lg font-semibold text-slate-100 mb-2">Rules</h2>
              <p className="text-sm text-slate-400 whitespace-pre-line">{tournament.rules}</p>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </motion.div>
  );
}
