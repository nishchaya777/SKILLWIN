'use client';

import { useEffect, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';
import { Card, CardContent } from '@/components/ui/card';
import { Table, Thead, Tbody, Tr, Th, Td } from '@/components/ui/table';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';

const tierColors: Record<string, string> = {
  bronze: 'text-amber-600 bg-amber-50', silver: 'text-gray-600 bg-gray-100',
  gold: 'text-yellow-700 bg-yellow-50', platinum: 'text-cyan-700 bg-cyan-50',
  diamond: 'text-purple-700 bg-purple-50',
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
        setRankings(d.data || []); setMeta(d.meta || { total: 0, page: 1, totalPages: 0 });
      }
      if (myRes.status === 'fulfilled') { setMyRank((myRes.value as any).data || myRes.value); }
    } catch {} finally { setIsLoading(false); }
  }

  useEffect(() => { loadLeaderboard(1); }, []);

  function handlePageChange(newPage: number) { setPage(newPage); loadLeaderboard(newPage); }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Leaderboard</h1>

      {myRank && (
        <Card className="bg-gradient-to-r from-primary-50 to-white border-primary-100">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white font-bold">#{myRank.rank || '--'}</div>
                <div><p className="text-sm font-semibold text-gray-900">Your Rank</p><p className="text-xs text-gray-500">ELO: {myRank.eloRating || 1000}</p></div>
              </div>
              <div className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${tierColors[myRank.tier] || tierColors.bronze}`}>{myRank.tier || 'bronze'}</div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card><CardContent>
        {isLoading ? (
          <div className="flex justify-center py-12"><Spinner /></div>
        ) : rankings.length === 0 ? (
          <EmptyState icon={<BarChart3 className="w-12 h-12" />} title="No rankings yet" description="Play games to appear on the leaderboard" />
        ) : (
          <>
            <Table><Thead><Tr><Th>Rank</Th><Th>Player</Th><Th>Rating</Th><Th>Tier</Th><Th>Games</Th><Th>Wins</Th></Tr></Thead>
              <Tbody>{rankings.map((r: any) => {
                const isMe = r.user?.id === user?.id || r.userId === user?.id;
                return (
                  <Tr key={r.id} className={isMe ? '!bg-primary-50/50' : ''}>
                    <Td className="font-bold text-gray-900">#{r.rank}</Td>
                    <Td><div className="flex items-center gap-2"><Avatar src={r.user?.avatarUrl} name={r.user?.displayName || r.user?.username || ''} size="sm" /><span className="font-medium text-gray-900">{r.user?.username || 'Player'}{isMe && <span className="text-primary ml-1">(You)</span>}</span></div></Td>
                    <Td className="font-semibold">{r.eloRating}</Td>
                    <Td><span className={`px-2 py-0.5 rounded-full text-xs font-bold capitalize ${tierColors[r.tier] || tierColors.bronze}`}>{r.tier}</span></Td>
                    <Td>{r.totalGames}</Td>
                    <Td>{r.totalWins}</Td>
                  </Tr>
                );
              })}</Tbody>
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
      </CardContent></Card>
    </div>
  );
}
