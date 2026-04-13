'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Trophy, Users, IndianRupee, Calendar } from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import { Tabs, TabList, Tab, TabPanel } from '@/components/ui/tabs';

const TAB_STATUS: Record<string, string | undefined> = {
  all: undefined, registration: 'registration', active: 'active', completed: 'completed',
};

function statusVariant(status: string): 'success' | 'warning' | 'danger' | 'default' {
  const map: Record<string, 'success' | 'warning' | 'danger' | 'default'> = {
    registration: 'warning', active: 'success', completed: 'default', cancelled: 'danger',
  };
  return map[status] || 'default';
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}

export default function TournamentsPage() {
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  async function loadTournaments(status?: string) {
    setIsLoading(true);
    try {
      const query = status ? `?status=${status}` : '';
      const res = await apiClient.get(`/tournaments${query}`);
      const data = (res.data || res) as any;
      setTournaments(data.data || data || []);
    } catch { setTournaments([]); } finally { setIsLoading(false); }
  }

  useEffect(() => { loadTournaments(); }, []);

  function handleTabChange(tabId: string) { loadTournaments(TAB_STATUS[tabId]); }

  function renderList() {
    if (isLoading) return <div className="flex justify-center py-12"><Spinner /></div>;
    if (tournaments.length === 0) return <EmptyState icon={<Trophy className="w-12 h-12" />} title="No tournaments" description="Check back later for upcoming tournaments" />;
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {tournaments.map((t) => (
          <Link key={t.id} href={`/tournaments/${t.id}`}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer h-full"><CardContent className="py-4">
              <div className="flex items-start justify-between mb-3">
                <h3 className="font-semibold text-gray-900 text-sm line-clamp-2">{t.name}</h3>
                <Badge variant={statusVariant(t.status)} className="ml-2 flex-shrink-0">{t.status}</Badge>
              </div>
              <div className="space-y-2 text-xs text-gray-600">
                <div className="flex items-center gap-1.5"><IndianRupee className="w-3.5 h-3.5 text-gray-400" /><span>Entry: {formatCurrency(t.entryFee || 0)}</span></div>
                <div className="flex items-center gap-1.5"><Trophy className="w-3.5 h-3.5 text-gray-400" /><span>Prize: {formatCurrency(t.prizePool || 0)}</span></div>
                <div className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-gray-400" /><span>{t.currentParticipants || 0}/{t.maxParticipants} players</span></div>
                {t.startDate && (<div className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-gray-400" /><span>{new Date(t.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></div>)}
              </div>
            </CardContent></Card>
          </Link>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Tournaments</h1>
        <Link href="/tournaments/my"><Button variant="outline" className="text-xs">My Entries</Button></Link>
      </div>
      <Tabs defaultTab="all" onChange={handleTabChange}>
        <TabList><Tab id="all">All</Tab><Tab id="registration">Registration</Tab><Tab id="active">Active</Tab><Tab id="completed">Completed</Tab></TabList>
        <TabPanel id="all">{renderList()}</TabPanel>
        <TabPanel id="registration">{renderList()}</TabPanel>
        <TabPanel id="active">{renderList()}</TabPanel>
        <TabPanel id="completed">{renderList()}</TabPanel>
      </Tabs>
    </div>
  );
}
