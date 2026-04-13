'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Trophy } from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, Thead, Tbody, Tr, Th, Td } from '@/components/ui/table';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';

function statusVariant(status: string): 'success' | 'warning' | 'danger' | 'default' {
  const map: Record<string, 'success' | 'warning' | 'danger' | 'default'> = {
    registered: 'warning', active: 'success', eliminated: 'danger', winner: 'success', completed: 'default',
  };
  return map[status] || 'default';
}

export default function MyTournamentsPage() {
  const [entries, setEntries] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await apiClient.get('/tournaments/my/entries');
        const data = (res.data || res) as any;
        setEntries(data.data || data || []);
      } catch { setEntries([]); } finally { setIsLoading(false); }
    }
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">My Tournaments</h1>
        <Link href="/tournaments"><span className="text-sm text-primary font-medium hover:underline">Browse All</span></Link>
      </div>
      <Card><CardContent>
        {isLoading ? (
          <div className="flex justify-center py-8"><Spinner /></div>
        ) : entries.length === 0 ? (
          <EmptyState icon={<Trophy className="w-12 h-12" />} title="No entries yet" description="Join a tournament to get started" action={<Link href="/tournaments" className="text-sm font-medium text-primary hover:underline">Browse Tournaments</Link>} />
        ) : (
          <Table><Thead><Tr><Th>Tournament</Th><Th>Status</Th><Th>Games</Th><Th>Wins</Th><Th>Score</Th></Tr></Thead>
            <Tbody>{entries.map((e) => (
              <Tr key={e.id}>
                <Td><Link href={`/tournaments/${e.tournamentId || e.tournament?.id}`} className="font-medium text-primary hover:underline">{e.tournament?.name || 'Tournament'}</Link></Td>
                <Td><Badge variant={statusVariant(e.status)}>{e.status}</Badge></Td>
                <Td>{e.gamesPlayed || 0}</Td>
                <Td>{e.wins || 0}</Td>
                <Td className="font-semibold">{e.score || 0}</Td>
              </Tr>
            ))}</Tbody>
          </Table>
        )}
      </CardContent></Card>
    </div>
  );
}
