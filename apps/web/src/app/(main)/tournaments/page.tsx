'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Trophy, Users, IndianRupee, Calendar, Crown } from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { Card, CardContent } from '@/components/ui/card';
import { GlassCard } from '@/components/ui/glass-card';
import { GlowButton } from '@/components/ui/glow-button';
import { GradientText } from '@/components/ui/gradient-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import { Tabs, TabList, Tab, TabPanel } from '@/components/ui/tabs';

const TAB_STATUS: Record<string, string | undefined> = {
  all: undefined,
  registration: 'registration',
  active: 'active',
  completed: 'completed',
};

function statusVariant(status: string): 'success' | 'warning' | 'danger' | 'default' {
  const map: Record<string, 'success' | 'warning' | 'danger' | 'default'> = {
    registration: 'warning',
    active: 'success',
    completed: 'default',
    cancelled: 'danger',
  };
  return map[status] || 'default';
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(amount);
}

const container = { hidden: {}, show: { transition: { staggerChildren: 0.1 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } };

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
    } catch {
      setTournaments([]);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadTournaments();
  }, []);

  function handleTabChange(tabId: string) {
    loadTournaments(TAB_STATUS[tabId]);
  }

  // Split out the featured tournament (first registration tournament)
  const featured = tournaments.find((t) => t.status === 'registration');
  const otherTournaments = tournaments;

  function renderList() {
    if (isLoading) {
      return <div className="flex justify-center py-12"><Spinner /></div>;
    }
    if (otherTournaments.length === 0) {
      return (
        <EmptyState
          icon={<Trophy className="w-12 h-12" />}
          title="No tournaments"
          description="Check back later for upcoming tournaments"
        />
      );
    }
    return (
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {otherTournaments.map((t) => (
          <motion.div key={t.id} variants={item}>
            <Link href={`/tournaments/${t.id}`}>
              <GlassCard
                hover
                padding="md"
                className="cursor-pointer h-full"
              >
                <div className="flex items-start justify-between mb-3">
                  <h3 className="font-semibold text-slate-100 text-sm line-clamp-2">{t.name}</h3>
                  <Badge variant={statusVariant(t.status)} className="ml-2 flex-shrink-0">
                    {t.status}
                  </Badge>
                </div>
                <div className="space-y-2.5 text-xs text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <IndianRupee className="w-3.5 h-3.5 text-slate-500" />
                    <span>Entry: <span className="font-mono text-slate-300">{formatCurrency(t.entryFee || 0)}</span></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-warning" />
                    <span>Prize: <span className="font-mono text-warning-400">{formatCurrency(t.prizePool || 0)}</span></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-slate-500" />
                    <span>{t.currentParticipants || 0}/{t.maxParticipants} players</span>
                  </div>
                  {t.startDate && (
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      <span>{new Date(t.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  )}
                </div>
              </GlassCard>
            </Link>
          </motion.div>
        ))}
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      <motion.div variants={item} className="flex items-center justify-between">
        <GradientText as="h1" className="text-2xl font-bold">
          Tournaments
        </GradientText>
        <Link href="/tournaments/my">
          <Button variant="outline" size="sm">My Entries</Button>
        </Link>
      </motion.div>

      {/* Featured Tournament Banner */}
      {featured && !isLoading && (
        <motion.div variants={item}>
          <Link href={`/tournaments/${featured.id}`}>
            <Card
              variant="gradient"
              className="cursor-pointer bg-gradient-to-r from-primary/20 via-surface to-accent/20 border-primary/30 hover:shadow-glow-sm transition-all duration-300"
            >
              <CardContent className="py-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="rounded-lg bg-gradient-to-br from-warning/20 to-warning/5 p-3">
                      <Crown className="w-6 h-6 text-warning" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="premium">Featured</Badge>
                      </div>
                      <p className="font-semibold text-slate-100 mt-1">{featured.name}</p>
                      <p className="text-sm text-slate-400">
                        <span className="font-mono text-warning-400">{formatCurrency(featured.prizePool || 0)}</span>
                        {' '}prize pool &middot; {featured.currentParticipants || 0}/{featured.maxParticipants} players
                      </p>
                    </div>
                  </div>
                  <GlowButton size="md">
                    Register
                  </GlowButton>
                </div>
              </CardContent>
            </Card>
          </Link>
        </motion.div>
      )}

      <motion.div variants={item}>
        <Tabs defaultTab="all" onChange={handleTabChange}>
          <TabList variant="pills">
            <Tab id="all">All</Tab>
            <Tab id="registration">Registration</Tab>
            <Tab id="active">Active</Tab>
            <Tab id="completed">Completed</Tab>
          </TabList>

          <TabPanel id="all">{renderList()}</TabPanel>
          <TabPanel id="registration">{renderList()}</TabPanel>
          <TabPanel id="active">{renderList()}</TabPanel>
          <TabPanel id="completed">{renderList()}</TabPanel>
        </Tabs>
      </motion.div>
    </motion.div>
  );
}
