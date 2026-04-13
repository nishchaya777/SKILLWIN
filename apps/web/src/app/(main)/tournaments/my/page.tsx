'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Trophy } from 'lucide-react';
import { motion } from 'framer-motion';
import { apiClient } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, Thead, Tbody, Tr, Th, Td } from '@/components/ui/table';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import { GradientText } from '@/components/ui/gradient-text';

function statusVariant(status: string): 'success' | 'warning' | 'danger' | 'default' {
  const map: Record<string, 'success' | 'warning' | 'danger' | 'default'> = {
    registered: 'warning',
    active: 'success',
    eliminated: 'danger',
    winner: 'success',
    completed: 'default',
  };
  return map[status] || 'default';
}

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.4, ease: 'easeOut' },
  }),
};

export default function MyTournamentsPage() {
  const [entries, setEntries] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await apiClient.get('/tournaments/my/entries');
        const data = (res.data || res) as any;
        setEntries(data.data || data || []);
      } catch {
        setEntries([]);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="space-y-6">
      <motion.div
        className="flex items-center justify-between"
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        custom={0}
      >
        <GradientText as="h1" className="text-2xl font-bold">
          My Tournaments
        </GradientText>
        <Link href="/tournaments">
          <span className="text-sm text-primary-400 font-medium hover:text-primary-300 transition-colors">
            Browse All
          </span>
        </Link>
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
            ) : entries.length === 0 ? (
              <EmptyState
                icon={<Trophy className="w-12 h-12" />}
                title="No entries yet"
                description="Join a tournament to get started"
                action={
                  <Link
                    href="/tournaments"
                    className="text-sm font-medium text-primary-400 hover:text-primary-300 transition-colors"
                  >
                    Browse Tournaments
                  </Link>
                }
              />
            ) : (
              <Table>
                <Thead>
                  <Tr>
                    <Th>Tournament</Th>
                    <Th>Status</Th>
                    <Th>Games</Th>
                    <Th>Wins</Th>
                    <Th>Score</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {entries.map((e, idx) => (
                    <motion.tr
                      key={e.id}
                      className={cn(
                        'border-b border-surface-200/50 transition-colors',
                        'hover:bg-surface-200/30',
                      )}
                      variants={fadeUp}
                      initial="hidden"
                      animate="visible"
                      custom={idx * 0.05 + 0.2}
                    >
                      <Td>
                        <Link
                          href={`/tournaments/${e.tournamentId || e.tournament?.id}`}
                          className="font-medium text-primary-400 hover:text-primary-300 transition-colors"
                        >
                          {e.tournament?.name || 'Tournament'}
                        </Link>
                      </Td>
                      <Td>
                        <Badge variant={statusVariant(e.status)}>
                          {e.status}
                        </Badge>
                      </Td>
                      <Td className="text-slate-300">{e.gamesPlayed || 0}</Td>
                      <Td className="text-slate-300">{e.wins || 0}</Td>
                      <Td className="font-semibold font-mono text-slate-100">{e.score || 0}</Td>
                    </motion.tr>
                  ))}
                </Tbody>
              </Table>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
