'use client';

import { useEffect, useState } from 'react';
import { Heart, Plus } from 'lucide-react';
import { cn } from '@/lib/cn';
import { apiClient } from '@/lib/api-client';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { GlowButton } from '@/components/ui/glow-button';
import { toast } from 'sonner';

export function LivesDisplay() {
  const [lives, setLives] = useState<number | null>(null);
  const [maxLives, setMaxLives] = useState(3);
  const [showPurchase, setShowPurchase] = useState(false);
  const [purchasing, setPurchasing] = useState(false);

  async function fetchLives() {
    try {
      const res = await apiClient.get('/player-lives');
      const data = (res.data || res) as any;
      setLives(data.livesRemaining ?? data.remainingLives ?? 3);
      setMaxLives(data.maxLives ?? 3);
    } catch {
      // Silently fail in header
    }
  }

  useEffect(() => {
    fetchLives();
  }, []);

  async function handlePurchase() {
    setPurchasing(true);
    try {
      await apiClient.post('/player-lives/purchase');
      toast.success('Extra life purchased!');
      setShowPurchase(false);
      fetchLives();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to purchase life');
    } finally {
      setPurchasing(false);
    }
  }

  if (lives === null) return null;

  return (
    <>
      <div
        className="flex items-center gap-0.5"
        title={`${lives} lives remaining`}
        aria-label={`Lives remaining: ${lives}`}
        role="status"
      >
        {Array.from({ length: maxLives }).map((_, i) => (
          <Heart
            key={i}
            className={cn(
              'w-4 h-4 transition-colors',
              i < lives
                ? 'text-danger fill-danger'
                : 'text-slate-600',
            )}
          />
        ))}
        {lives === 0 && (
          <button
            onClick={() => setShowPurchase(true)}
            className="ml-1 w-5 h-5 rounded-full bg-primary/20 text-primary hover:bg-primary/30 flex items-center justify-center transition-colors animate-pulse"
            aria-label="Buy extra life"
          >
            <Plus className="w-3 h-3" />
          </button>
        )}
      </div>

      <Modal isOpen={showPurchase} onClose={() => setShowPurchase(false)} title="Buy Extra Life">
        <div className="space-y-4">
          <div className="flex items-center justify-center py-4">
            <div className="w-16 h-16 rounded-full bg-danger/10 flex items-center justify-center">
              <Heart className="w-8 h-8 text-danger fill-danger" />
            </div>
          </div>
          <p className="text-sm text-slate-300 text-center">
            Purchase 1 extra life for <span className="font-bold text-primary-400">&#8377;49</span>.
            Amount will be deducted from your wallet balance.
          </p>
          <p className="text-xs text-slate-500 text-center">
            Max 1 extra life purchase per week. Lives reset every Sunday at midnight.
          </p>
          <div className="flex gap-2">
            <GlowButton className="flex-1" onClick={handlePurchase} isLoading={purchasing}>
              Buy Life (&#8377;49)
            </GlowButton>
            <Button variant="outline" className="flex-1" onClick={() => setShowPurchase(false)}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
