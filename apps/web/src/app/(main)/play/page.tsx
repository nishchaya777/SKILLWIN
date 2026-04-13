'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Swords, Clock, X, Heart, ShoppingCart } from 'lucide-react';
import { useGameStore } from '@/stores/game-store';
import { useMatchmakingSocket } from '@/hooks/use-matchmaking-socket';
import { cn } from '@/lib/cn';
import { GlassCard } from '@/components/ui/glass-card';
import { GlowButton } from '@/components/ui/glow-button';
import { GradientText } from '@/components/ui/gradient-text';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api-client';

const TIME_CONTROLS = [
  { id: 'bullet_1_0', label: 'Bullet', time: '1+0', description: '1 minute, no increment' },
  { id: 'blitz_3_2', label: 'Blitz', time: '3+2', description: '3 minutes, 2s increment' },
  { id: 'rapid_10_5', label: 'Rapid', time: '10+5', description: '10 minutes, 5s increment' },
];

const container = { hidden: {}, show: { transition: { staggerChildren: 0.1 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } };

export default function PlayPage() {
  const { matchmaking } = useGameStore();
  const { joinQueue, leaveQueue } = useMatchmakingSocket();
  const [selectedTime, setSelectedTime] = useState('blitz_3_2');
  const [livesCount, setLivesCount] = useState<number | null>(null);
  const [checkingLives, setCheckingLives] = useState(false);
  const [purchasingLife, setPurchasingLife] = useState(false);

  async function handleFindMatch() {
    setCheckingLives(true);
    try {
      const res = await apiClient.get('/player-lives');
      const data = (res.data || res) as any;
      const lives = data.remainingLives ?? data.lives ?? 3;
      setLivesCount(lives);

      if (lives <= 0) {
        toast.error('No lives remaining! Buy an extra life or wait for weekly reset.');
        return;
      }

      joinQueue('chess', selectedTime);
    } catch {
      toast.error('Failed to check lives. Try again.');
    } finally {
      setCheckingLives(false);
    }
  }

  function handleCancel() {
    leaveQueue();
  }

  const waitSeconds = Math.floor(matchmaking.waitTimeMs / 1000);

  return (
    <div className="space-y-6 max-w-xl mx-auto">
      <GradientText as="h1" className="text-2xl font-bold">
        Play Chess
      </GradientText>

      {/* Time Control Selection */}
      <AnimatePresence mode="wait">
        {!matchmaking.isSearching && (
          <motion.div
            key="selection"
            variants={container}
            initial="hidden"
            animate="show"
            exit={{ opacity: 0, y: -16 }}
            className="space-y-4"
          >
            <motion.p variants={item} className="text-sm font-medium text-slate-400">
              Select Time Control
            </motion.p>
            <motion.div variants={item} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {TIME_CONTROLS.map((tc) => (
                <button
                  key={tc.id}
                  onClick={() => setSelectedTime(tc.id)}
                  className={cn(
                    'text-left rounded-xl p-4 transition-all duration-200',
                    'glass-card',
                    selectedTime === tc.id
                      ? 'border-primary shadow-glow ring-1 ring-primary/50'
                      : 'hover:shadow-glow-sm hover:border-primary/20',
                  )}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Clock className="w-4 h-4 text-slate-400" />
                    <span className="font-bold font-mono text-slate-100">{tc.time}</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-200">{tc.label}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{tc.description}</p>
                </button>
              ))}
            </motion.div>

            <motion.div variants={item}>
              <GlowButton
                className="w-full mt-2"
                size="lg"
                onClick={handleFindMatch}
                isLoading={checkingLives}
              >
                <Swords className="w-5 h-5 mr-2" />
                Find Match
              </GlowButton>
            </motion.div>
          </motion.div>
        )}

        {/* Matchmaking Searching State */}
        {matchmaking.isSearching && (
          <motion.div
            key="searching"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
          >
            <GlassCard padding="lg" className="text-center border-primary/20">
              {/* Expanding Ring Animation */}
              <div className="flex justify-center mb-6">
                <div className="relative w-24 h-24 flex items-center justify-center">
                  {/* Concentric expanding rings */}
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      className="absolute inset-0 rounded-full border-2 border-primary/40"
                      initial={{ scale: 0.5, opacity: 0.8 }}
                      animate={{
                        scale: [0.5, 1.6],
                        opacity: [0.6, 0],
                      }}
                      transition={{
                        duration: 2,
                        repeat: Infinity,
                        delay: i * 0.6,
                        ease: 'easeOut',
                      }}
                    />
                  ))}
                  {/* Center icon */}
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                  >
                    <Swords className="w-8 h-8 text-primary" />
                  </motion.div>
                </div>
              </div>

              <h2 className="text-lg font-bold text-slate-100 mb-1">Finding Opponent...</h2>
              <p className="text-sm text-slate-400 mb-6">
                {selectedTime.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())}
              </p>

              <div className="flex items-center justify-center gap-6 text-sm text-slate-400 mb-6">
                {waitSeconds > 0 && (
                  <div>
                    <span className="font-mono font-medium text-slate-200">{waitSeconds}s</span>
                    <span className="text-slate-500 ml-1">elapsed</span>
                  </div>
                )}
                {matchmaking.currentRange > 0 && (
                  <div>
                    <span className="font-mono font-medium text-slate-200">&plusmn;{matchmaking.currentRange}</span>
                    <span className="text-slate-500 ml-1">rating range</span>
                  </div>
                )}
                {matchmaking.queueSize > 0 && (
                  <div>
                    <span className="font-mono font-medium text-slate-200">{matchmaking.queueSize}</span>
                    <span className="text-slate-500 ml-1">in queue</span>
                  </div>
                )}
              </div>

              <Button variant="outline" onClick={handleCancel}>
                <X className="w-4 h-4 mr-1.5" />
                Cancel
              </Button>
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Game Info Cards */}
      {!matchmaking.isSearching && (
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-2 gap-3 mt-4"
        >
          <motion.div variants={item}>
            <GlassCard padding="sm" className="text-center py-4">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <Heart className="w-4 h-4 text-danger" />
              </div>
              <p className="text-2xl font-bold font-mono text-primary">
                {livesCount !== null ? livesCount : '--'}
              </p>
              <p className="text-xs text-slate-500 uppercase tracking-wider">Lives Remaining</p>
              {livesCount !== null && livesCount <= 0 && (
                <button
                  onClick={async () => {
                    setPurchasingLife(true);
                    try {
                      await apiClient.post('/player-lives/purchase');
                      toast.success('Extra life purchased!');
                      const res = await apiClient.get('/player-lives');
                      const data = (res.data || res) as any;
                      setLivesCount(data.remainingLives ?? data.lives ?? 1);
                    } catch (err: any) {
                      toast.error(err?.message || 'Purchase failed');
                    } finally {
                      setPurchasingLife(false);
                    }
                  }}
                  disabled={purchasingLife}
                  className="mt-2 inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-primary/20 text-primary-400 hover:bg-primary/30 transition-colors"
                >
                  <ShoppingCart className="w-3 h-3" />
                  {purchasingLife ? 'Buying...' : 'Buy Life (₹49)'}
                </button>
              )}
            </GlassCard>
          </motion.div>
          <motion.div variants={item}>
            <GlassCard padding="sm" className="text-center py-4">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <Swords className="w-4 h-4 text-accent" />
              </div>
              <p className="text-2xl font-bold text-slate-100">Chess</p>
              <p className="text-xs text-slate-500 uppercase tracking-wider">Game Type</p>
            </GlassCard>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
