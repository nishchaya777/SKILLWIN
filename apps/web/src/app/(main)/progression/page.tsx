'use client';

import { useEffect, useState } from 'react';
import { Zap, Award, Lock, Star, Trophy, Crown, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import { apiClient } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { StatCard } from '@/components/ui/stat-card';
import { GradientText } from '@/components/ui/gradient-text';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Tabs, TabList, Tab, TabPanel } from '@/components/ui/tabs';
import { GlassCard } from '@/components/ui/glass-card';
import { Avatar } from '@/components/ui/avatar';
import { EmptyState } from '@/components/ui/empty-state';
import { Table, Thead, Tbody, Tr, Th, Td } from '@/components/ui/table';

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
};

function categoryIcon(category: string) {
  switch (category) {
    case 'wins': return <Trophy className="w-4 h-4" />;
    case 'streak': return <Zap className="w-4 h-4" />;
    case 'tournament': return <Crown className="w-4 h-4" />;
    default: return <Star className="w-4 h-4" />;
  }
}

export default function ProgressionPage() {
  const [progression, setProgression] = useState<any>(null);
  const [badges, setBadges] = useState<any[]>([]);
  const [achievements, setAchievements] = useState<any[]>([]);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [leaderMeta, setLeaderMeta] = useState({ total: 0, page: 1, totalPages: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('achievements');
  const [lbPage, setLbPage] = useState(1);

  useEffect(() => {
    async function load() {
      try {
        const [progRes, badgeRes, achRes] = await Promise.allSettled([
          apiClient.get('/progression/me'),
          apiClient.get('/progression/me/badges'),
          apiClient.get('/progression/achievements'),
        ]);

        if (progRes.status === 'fulfilled') {
          setProgression((progRes.value as any).data || progRes.value);
        }
        if (badgeRes.status === 'fulfilled') {
          const d = (badgeRes.value as any).data || badgeRes.value;
          setBadges(Array.isArray(d) ? d : []);
        }
        if (achRes.status === 'fulfilled') {
          const d = (achRes.value as any).data || achRes.value;
          setAchievements(Array.isArray(d) ? d : []);
        }
      } catch {} finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  async function loadLeaderboard(page: number) {
    try {
      const res = await apiClient.get(`/progression/leaderboard?page=${page}&limit=20`);
      const d = (res as any).data || res;
      setLeaderboard(d.data || []);
      setLeaderMeta(d.meta || { total: 0, page: 1, totalPages: 0 });
      setLbPage(page);
    } catch {}
  }

  useEffect(() => {
    if (activeTab === 'leaderboard' && leaderboard.length === 0) {
      loadLeaderboard(1);
    }
  }, [activeTab]);

  if (isLoading) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  }

  const level = progression?.level || 1;
  const xp = progression?.xp || 0;
  const nextLevelXp = progression?.nextLevelXp || 100;
  const xpPercent = nextLevelXp > 0 ? Math.min(100, Math.round((xp / nextLevelXp) * 100)) : 0;

  // Map badge IDs to unlocked set for quick lookup
  const unlockedIds = new Set(badges.map((b) => b.achievementId || b.id));

  return (
    <motion.div
      className="space-y-6"
      variants={stagger}
      initial="hidden"
      animate="visible"
    >
      <motion.div variants={fadeUp}>
        <GradientText as="h1" className="text-2xl font-bold">
          Progression
        </GradientText>
      </motion.div>

      {/* Level & XP Card */}
      <motion.div variants={fadeUp}>
        <GlassCard padding="lg" className="border-primary/20">
          <div className="flex items-center gap-6">
            <div className="flex-shrink-0 w-20 h-20 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-glow">
              <span className="text-2xl font-bold font-mono text-white">{level}</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-2 mb-1">
                <h2 className="text-lg font-bold text-slate-100">Level {level}</h2>
                <span className="text-xs text-slate-500">
                  {xp.toLocaleString()} / {nextLevelXp.toLocaleString()} XP
                </span>
              </div>
              <ProgressBar value={xpPercent} variant="gradient" size="md" />
              <p className="text-xs text-slate-500 mt-1.5">
                {(nextLevelXp - xp).toLocaleString()} XP to next level
              </p>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Stats Row */}
      <motion.div className="grid grid-cols-2 sm:grid-cols-4 gap-4" variants={stagger}>
        <motion.div variants={fadeUp}>
          <StatCard
            icon={<Zap className="w-5 h-5 text-primary-400" />}
            label="Total XP"
            value={xp.toLocaleString()}
            variant="gradient"
          />
        </motion.div>
        <motion.div variants={fadeUp}>
          <StatCard
            icon={<Award className="w-5 h-5 text-accent" />}
            label="Badges"
            value={badges.length}
          />
        </motion.div>
        <motion.div variants={fadeUp}>
          <StatCard
            icon={<Trophy className="w-5 h-5 text-success-400" />}
            label="Achievements"
            value={`${badges.length}/${achievements.length}`}
          />
        </motion.div>
        <motion.div variants={fadeUp}>
          <StatCard
            icon={<Star className="w-5 h-5 text-warning-400" />}
            label="Level"
            value={level}
          />
        </motion.div>
      </motion.div>

      {/* Tabs: Achievements / Badges / XP Leaderboard */}
      <motion.div variants={fadeUp}>
        <Tabs defaultTab={activeTab} onChange={setActiveTab}>
          <TabList>
            <Tab id="achievements">Achievements</Tab>
            <Tab id="badges">My Badges</Tab>
            <Tab id="leaderboard">XP Leaderboard</Tab>
          </TabList>

          {/* Achievements Grid */}
          <TabPanel id="achievements">
            {achievements.length === 0 ? (
              <EmptyState title="No achievements" description="Achievements will appear here as they are added." />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">
                {achievements.map((ach) => {
                  const unlocked = unlockedIds.has(ach.id);
                  return (
                    <div
                      key={ach.id}
                      className={cn(
                        'rounded-xl p-4 border transition-all duration-200',
                        unlocked
                          ? 'bg-gradient-to-br from-primary/10 to-accent/5 border-primary/30 shadow-glow-sm'
                          : 'bg-surface-200/20 border-surface-200 opacity-60',
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <div className={cn(
                          'w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0',
                          unlocked ? 'bg-primary/20 text-primary' : 'bg-surface-200 text-slate-600',
                        )}>
                          {unlocked ? categoryIcon(ach.category || 'general') : <Lock className="w-4 h-4" />}
                        </div>
                        <div className="min-w-0">
                          <p className={cn(
                            'text-sm font-semibold',
                            unlocked ? 'text-slate-100' : 'text-slate-500',
                          )}>
                            {ach.name}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">{ach.description}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge variant={unlocked ? 'success' : 'default'}>
                              {unlocked ? 'Unlocked' : 'Locked'}
                            </Badge>
                            <span className="text-xs text-slate-500">+{ach.xpReward || 0} XP</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </TabPanel>

          {/* My Badges */}
          <TabPanel id="badges">
            {badges.length === 0 ? (
              <EmptyState
                icon={<Award className="w-8 h-8" />}
                title="No badges yet"
                description="Complete achievements to earn badges."
              />
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mt-4">
                {badges.map((badge) => (
                  <GlassCard key={badge.id} padding="sm" hover className="text-center py-5">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-accent mx-auto flex items-center justify-center mb-3 shadow-glow-sm">
                      <Award className="w-6 h-6 text-white" />
                    </div>
                    <p className="text-sm font-semibold text-slate-100">{badge.name}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {badge.unlockedAt
                        ? new Date(badge.unlockedAt).toLocaleDateString('en-IN')
                        : ''}
                    </p>
                  </GlassCard>
                ))}
              </div>
            )}
          </TabPanel>

          {/* XP Leaderboard */}
          <TabPanel id="leaderboard">
            {leaderboard.length === 0 ? (
              <EmptyState
                icon={<Users className="w-8 h-8" />}
                title="No leaderboard data"
                description="Play games to earn XP and rank up."
              />
            ) : (
              <>
                <Table>
                  <Thead>
                    <Tr>
                      <Th>Rank</Th>
                      <Th>Player</Th>
                      <Th>Level</Th>
                      <Th>XP</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {leaderboard.map((entry, i) => (
                      <Tr key={entry.id || i}>
                        <Td>
                          <span className={cn(
                            'font-mono font-bold',
                            i === 0 && lbPage === 1 ? 'text-warning-400' : 'text-slate-400',
                          )}>
                            #{(lbPage - 1) * 20 + i + 1}
                          </span>
                        </Td>
                        <Td>
                          <div className="flex items-center gap-2">
                            <Avatar name={entry.username || entry.displayName || ''} size="sm" />
                            <span className="text-sm text-slate-200">
                              {entry.displayName || entry.username || 'Player'}
                            </span>
                          </div>
                        </Td>
                        <Td className="font-mono text-slate-300">{entry.level || 1}</Td>
                        <Td className="font-mono text-primary-400">{(entry.xp || 0).toLocaleString()}</Td>
                      </Tr>
                    ))}
                  </Tbody>
                </Table>
                {leaderMeta.totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => loadLeaderboard(lbPage - 1)}
                      disabled={lbPage <= 1}
                    >
                      Previous
                    </Button>
                    <span className="text-sm text-slate-400">
                      Page {lbPage} of {leaderMeta.totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => loadLeaderboard(lbPage + 1)}
                      disabled={lbPage >= leaderMeta.totalPages}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </>
            )}
          </TabPanel>
        </Tabs>
      </motion.div>
    </motion.div>
  );
}
