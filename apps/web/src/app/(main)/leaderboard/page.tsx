'use client';

import { useEffect, useState } from 'react';
import { BarChart3, Crown, Shield, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';
import { cn } from '@/lib/cn';
import { Card, CardContent } from '@/components/ui/card';
import { GlassCard } from '@/components/ui/glass-card';
import { GradientText } from '@/components/ui/gradient-text';
import { Table, Thead, Tbody, Tr, Th, Td } from '@/components/ui/table';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';

function tierIcon(tier: string) {
  switch (tier) {
    case 'diamond':
    case 'platinum':
      return <Crown className="w-3.5 h-3.5" />;
    case 'gold':
    case 'silver':
      return <Shield className="w-3.5 h-3.5" />;
    default:
      return <Star className="w-3.5 h-3.5" />;
  }
}

function tierBadgeVariant(tier: string): 'premium' | 'info' | 'warning' | 'default' {
  switch (tier) {
    case 'diamond':
    case 'platinum':
      return 'premium';
    case 'gold':
      return 'warning';
    case 'silver':
      return 'default';
    default:
      return 'info';
  }
}

function rowRankBg(rank: number): string {
  if (rank === 1) return 'bg-rank-gold/10';
  if (rank === 2) return 'bg-rank-silver/10';
  if (rank === 3) return 'bg-rank-bronze/10';
  return '';
}

function rankMedal(rank: number): string {
  if (rank === 1) return 'text-rank-gold';
  if (rank === 2) return 'text-rank-silver';
  if (rank === 3) return 'text-rank-bronze';
  return 'text-slate-400';
}

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.4, ease: 'easeOut' },
  }),
};

export default function LeaderboardPage() {
  const { user } = useAuthStore();
  const [rankings, setRankings] = useState<any[]>([]);
  const [myRank, setMyRank] = useState<any>(null);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);

  async function loadLeaderboard(p: number = 1) {
    setIsLoading(true);
    try {
      const [lbRes, myRes] = await Promise.allSettled([
        apiClient.get(`/rankings/global/chess?page=${p}&limit=50`),
        apiClient.get('/rankings/me/chess'),
      ]);
      if (lbRes.status === 'fulfilled') {
        const d = (lbRes.value as any).data || lbRes.value;
        setRankings(d.data || []);
        setMeta(d.meta || { total: 0, page: 1, totalPages: 0 });
      }
      if (myRes.status === 'fulfilled') {
        setMyRank((myRes.value as any).data || myRes.value);
      }
    } catch {} finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadLeaderboard(1);
  }, []);

  function handlePageChange(newPage: number) {
    setPage(newPage);
    loadLeaderboard(newPage);
  }

  return (
    <div className="space-y-6">
      <motion.div
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        custom={0}
      >
        <GradientText as="h1" className="text-2xl font-bold">
          Leaderboard
        </GradientText>
      </motion.div>

      {/* Your Rank Card */}
      {myRank && (
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          custom={1}
        >
          <GlassCard
            className="border border-primary/20 bg-gradient-to-r from-primary/10 to-accent/10"
            padding="md"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-bold text-lg font-mono shadow-glow-sm">
                  #{myRank.rank || '--'}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-100">Your Rank</p>
                  <p className="text-xs text-slate-400 font-mono">
                    ELO: {myRank.eloRating || 1000}
                  </p>
                </div>
              </div>
              <Badge variant={tierBadgeVariant(myRank.tier || 'bronze')}>
                <span className="inline-flex items-center gap-1.5">
                  {tierIcon(myRank.tier || 'bronze')}
                  {myRank.tier || 'bronze'}
                </span>
              </Badge>
            </div>
          </GlassCard>
        </motion.div>
      )}

      {/* Rankings Table */}
      <motion.div
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        custom={2}
      >
        <Card>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-12"><Spinner /></div>
            ) : rankings.length === 0 ? (
              <EmptyState
                icon={<BarChart3 className="w-12 h-12" />}
                title="No rankings yet"
                description="Play games to appear on the leaderboard"
              />
            ) : (
              <>
                <Table>
                  <Thead>
                    <Tr>
                      <Th>Rank</Th>
                      <Th>Player</Th>
                      <Th>Rating</Th>
                      <Th>Tier</Th>
                      <Th>Games</Th>
                      <Th>Wins</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {rankings.map((r: any) => {
                      const isMe = r.user?.id === user?.id || r.userId === user?.id;
                      return (
                        <Tr
                          key={r.id}
                          className={cn(
                            rowRankBg(r.rank),
                            isMe && 'ring-1 ring-inset ring-primary/30 bg-primary/5',
                          )}
                        >
                          <Td className={cn('font-bold font-mono', rankMedal(r.rank))}>
                            #{r.rank}
                          </Td>
                          <Td>
                            <div className="flex items-center gap-2">
                              <Avatar
                                src={r.user?.avatarUrl}
                                name={r.user?.displayName || r.user?.username || ''}
                                size="sm"
                              />
                              <span className="font-medium text-slate-200">
                                {r.user?.username || 'Player'}
                                {isMe && (
                                  <span className="text-primary-400 ml-1">(You)</span>
                                )}
                              </span>
                            </div>
                          </Td>
                          <Td className="font-semibold font-mono text-slate-200">
                            {r.eloRating}
                          </Td>
                          <Td>
                            <Badge variant={tierBadgeVariant(r.tier)}>
                              <span className="inline-flex items-center gap-1">
                                {tierIcon(r.tier)}
                                {r.tier}
                              </span>
                            </Badge>
                          </Td>
                          <Td className="text-slate-400">{r.totalGames}</Td>
                          <Td className="text-slate-400">{r.totalWins}</Td>
                        </Tr>
                      );
                    })}
                  </Tbody>
                </Table>
                {meta.totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(page - 1)}
                      disabled={page <= 1}
                    >
                      Previous
                    </Button>
                    <span className="text-sm text-slate-400">
                      Page {page} of {meta.totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(page + 1)}
                      disabled={page >= meta.totalPages}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
