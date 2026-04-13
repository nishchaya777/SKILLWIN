'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Trophy, Users, IndianRupee, Calendar, ChevronLeft } from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, Thead, Tbody, Tr, Th, Td } from '@/components/ui/table';
import { Avatar } from '@/components/ui/avatar';
import { Spinner } from '@/components/ui/spinner';
import { toast } from 'sonner';

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}

function statusVariant(status: string): 'success' | 'warning' | 'danger' | 'default' {
  const map: Record<string, 'success' | 'warning' | 'danger' | 'default'> = { registration: 'warning', active: 'success', completed: 'default', cancelled: 'danger' };
  return map[status] || 'default';
}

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
      if (tRes.status === 'fulfilled') setTournament((tRes.value as any).data || tRes.value);
      if (lbRes.status === 'fulfilled') { const d = (lbRes.value as any).data || lbRes.value; setLeaderboard(d.data || d || []); }
    } catch {} finally { setIsLoading(false); }
  }

  useEffect(() => { load(); }, [tournamentId]);

  async function handleJoin() {
    setJoining(true);
    try { await apiClient.post(`/tournaments/${tournamentId}/join`); toast.success('Joined tournament!'); load(); } catch (err: any) { toast.error(err.message); } finally { setJoining(false); }
  }

  async function handleLeave() {
    setLeaving(true);
    try { await apiClient.post(`/tournaments/${tournamentId}/leave`); toast.success('Left tournament. Entry fee refunded.'); load(); } catch (err: any) { toast.error(err.message); } finally { setLeaving(false); }
  }

  if (isLoading) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;

  if (!tournament) {
    return (<div className="text-center py-16"><p className="text-gray-500">Tournament not found</p><Button variant="outline" className="mt-4" onClick={() => router.push('/tournaments')}>Back to Tournaments</Button></div>);
  }

  const isRegistered = tournament.entries?.some((e: any) => e.userId === user?.id);
  const canJoin = tournament.status === 'registration' && !isRegistered && (tournament.currentParticipants || 0) < tournament.maxParticipants;
  const canLeave = tournament.status === 'registration' && isRegistered;

  return (
    <div className="space-y-6 max-w-3xl">
      <button onClick={() => router.push('/tournaments')} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
        <ChevronLeft className="w-4 h-4" /> Back to Tournaments
      </button>

      <Card><CardContent className="py-5">
        <div className="flex items-start justify-between mb-4">
          <div><h1 className="text-xl font-bold text-gray-900">{tournament.name}</h1>{tournament.description && <p className="text-sm text-gray-500 mt-1">{tournament.description}</p>}</div>
          <Badge variant={statusVariant(tournament.status)} className="text-xs">{tournament.status}</Badge>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div><IndianRupee className="w-4 h-4 text-gray-400 mx-auto mb-1" /><p className="text-sm font-bold text-gray-900">{formatCurrency(tournament.entryFee || 0)}</p><p className="text-[10px] text-gray-500 uppercase">Entry Fee</p></div>
          <div><Trophy className="w-4 h-4 text-warning mx-auto mb-1" /><p className="text-sm font-bold text-gray-900">{formatCurrency(tournament.prizePool || 0)}</p><p className="text-[10px] text-gray-500 uppercase">Prize Pool</p></div>
          <div><Users className="w-4 h-4 text-gray-400 mx-auto mb-1" /><p className="text-sm font-bold text-gray-900">{tournament.currentParticipants || 0}/{tournament.maxParticipants}</p><p className="text-[10px] text-gray-500 uppercase">Players</p></div>
          <div><Calendar className="w-4 h-4 text-gray-400 mx-auto mb-1" /><p className="text-sm font-bold text-gray-900">{tournament.startDate ? new Date(tournament.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'TBD'}</p><p className="text-[10px] text-gray-500 uppercase">Start Date</p></div>
        </div>
        <div className="mt-4 flex gap-2">
          {canJoin && <Button className="flex-1" onClick={handleJoin} isLoading={joining}>Join Tournament ({formatCurrency(tournament.entryFee || 0)})</Button>}
          {canLeave && <Button variant="outline" className="flex-1" onClick={handleLeave} isLoading={leaving}>Leave Tournament</Button>}
          {isRegistered && tournament.status !== 'registration' && <Badge variant="success" className="text-sm px-4 py-2">Registered</Badge>}
        </div>
      </CardContent></Card>

      <Card><CardContent>
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Participants</h2>
        {leaderboard.length === 0 ? <p className="text-sm text-gray-400 text-center py-6">No participants yet</p> : (
          <Table><Thead><Tr><Th>#</Th><Th>Player</Th><Th>Score</Th><Th>Games</Th><Th>Wins</Th></Tr></Thead>
            <Tbody>{leaderboard.map((entry, idx) => {
              const isMe = entry.userId === user?.id || entry.user?.id === user?.id;
              return (
                <Tr key={entry.id} className={isMe ? '!bg-primary-50/50' : ''}>
                  <Td className="font-bold">{idx + 1}</Td>
                  <Td><div className="flex items-center gap-2"><Avatar src={entry.user?.avatarUrl} name={entry.user?.username || ''} size="sm" /><span className="font-medium text-gray-900">{entry.user?.username || 'Player'}{isMe && <span className="text-primary ml-1">(You)</span>}</span></div></Td>
                  <Td className="font-semibold">{entry.score || 0}</Td>
                  <Td>{entry.gamesPlayed || 0}</Td>
                  <Td>{entry.wins || 0}</Td>
                </Tr>
              );
            })}</Tbody>
          </Table>
        )}
      </CardContent></Card>

      {tournament.rules && (<Card><CardContent><h2 className="text-lg font-semibold text-gray-900 mb-2">Rules</h2><p className="text-sm text-gray-600 whitespace-pre-line">{tournament.rules}</p></CardContent></Card>)}
    </div>
  );
}
