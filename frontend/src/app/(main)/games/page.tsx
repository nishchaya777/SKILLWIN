'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Gamepad2 } from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';
import { Card, CardContent } from '@/components/ui/card';
import { Table, Thead, Tbody, Tr, Th, Td } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';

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

  function getResult(game: any): { text: string; variant: 'success' | 'danger' | 'default' } {
    if (game.winnerId === user?.id) return { text: 'Won', variant: 'success' };
    if (game.winnerId && game.winnerId !== user?.id) return { text: 'Lost', variant: 'danger' };
    return { text: 'Draw', variant: 'default' };
  }

  function getOpponentName(game: any): string {
    if (game.player1?.id === user?.id) {
      return game.player2?.username || game.player2?.displayName || 'Opponent';
    }
    return game.player1?.username || game.player1?.displayName || 'Opponent';
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Game History</h1>

      <Card>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8"><Spinner /></div>
          ) : games.length === 0 ? (
            <EmptyState
              icon={<Gamepad2 className="w-12 h-12" />}
              title="No games yet"
              description="Play a game to see your history here"
              action={<Link href="/play" className="text-sm font-medium text-primary hover:underline">Play Now</Link>}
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
                  {games.map((g) => {
                    const result = getResult(g);
                    return (
                      <Tr key={g.id}>
                        <Td className="text-xs text-gray-500">
                          {new Date(g.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </Td>
                        <Td className="font-medium text-gray-900">{getOpponentName(g)}</Td>
                        <Td><Badge variant={result.variant}>{result.text}</Badge></Td>
                        <Td className="text-xs text-gray-500 capitalize">{(g.result || '').replace(/_/g, ' ')}</Td>
                        <Td className="text-xs text-gray-500">{g.totalMoves || '--'}</Td>
                      </Tr>
                    );
                  })}
                </Tbody>
              </Table>
              {meta.totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-4">
                  <Button variant="outline" onClick={() => handlePageChange(page - 1)} disabled={page <= 1} className="text-xs px-3 py-1.5">Previous</Button>
                  <span className="text-sm text-gray-500">Page {page} of {meta.totalPages}</span>
                  <Button variant="outline" onClick={() => handlePageChange(page + 1)} disabled={page >= meta.totalPages} className="text-xs px-3 py-1.5">Next</Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
