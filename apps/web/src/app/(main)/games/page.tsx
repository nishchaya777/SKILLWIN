'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Gamepad2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';
import { cn } from '@/lib/cn';
import { Card, CardContent } from '@/components/ui/card';
import { Table, Thead, Tbody, Tr, Th, Td } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import { GradientText } from '@/components/ui/gradient-text';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.4, ease: 'easeOut' },
  }),
};

export default function GamesHistoryPage() {
  const { user } = useAuthStore();
  const [games, setGames] = useState<any[]>([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);

  async function loadGames(p: number) {
    setIsLoading(true);
    try {
      const res = await apiClient.get(`/games/history?page=${p}&limit=20`);
      const data = (res.data || res) as any;
      setGames(data.data || []);
      setMeta(data.meta || { total: 0, page: 1, totalPages: 0 });
    } catch {
      setGames([]);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => { loadGames(1); }, []);

  function handlePageChange(newPage: number) {
    setPage(newPage);
    loadGames(newPage);
  }

  function getResult(game: any): { text: string; variant: 'success' | 'danger' | 'default'; glow: boolean } {
    if (game.winnerId === user?.id) return { text: 'Won', variant: 'success', glow: true };
    if (game.winnerId && game.winnerId !== user?.id) return { text: 'Lost', variant: 'danger', glow: false };
    return { text: 'Draw', variant: 'default', glow: false };
  }

  function getOpponentName(game: any): string {
    if (game.player1?.id === user?.id) {
      return game.player2?.username || game.player2?.displayName || 'Opponent';
    }
    return game.player1?.username || game.player1?.displayName || 'Opponent';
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
          Game History
        </GradientText>
      </motion.div>

      <motion.div
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        custom={1}
      >
        <Card>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8"><Spinner /></div>
            ) : games.length === 0 ? (
              <EmptyState
                icon={<Gamepad2 className="w-12 h-12" />}
                title="No games yet"
                description="Play a game to see your history here"
                action={
                  <Link
                    href="/play"
                    className="text-sm font-medium text-primary-400 hover:text-primary-300 transition-colors"
                  >
                    Play Now
                  </Link>
                }
              />
            ) : (
              <>
                <Table>
                  <Thead>
                    <Tr>
                      <Th>Date</Th>
                      <Th>Opponent</Th>
                      <Th>Result</Th>
                      <Th>Reason</Th>
                      <Th>Moves</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {games.map((g, idx) => {
                      const result = getResult(g);
                      return (
                        <motion.tr
                          key={g.id}
                          className={cn(
                            'border-b border-surface-200/50 transition-colors',
                            'hover:bg-surface-200/30',
                          )}
                          variants={fadeUp}
                          initial="hidden"
                          animate="visible"
                          custom={idx * 0.04 + 0.2}
                        >
                          <Td className="text-xs text-slate-500">
                            {new Date(g.createdAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                            })}
                          </Td>
                          <Td className="font-medium text-slate-200">
                            {getOpponentName(g)}
                          </Td>
                          <Td>
                            <Badge
                              variant={result.variant}
                              className={cn(
                                result.glow && 'shadow-glow-sm',
                              )}
                            >
                              {result.text}
                            </Badge>
                          </Td>
                          <Td className="text-xs text-slate-500 capitalize">
                            {(g.result || '').replace(/_/g, ' ')}
                          </Td>
                          <Td className="text-xs text-slate-400 font-mono">
                            {g.totalMoves || '--'}
                          </Td>
                        </motion.tr>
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
