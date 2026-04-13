'use client';

import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { apiClient } from '@/lib/api-client';

export function LivesDisplay() {
  const [lives, setLives] = useState<number | null>(null);
  const maxLives = 3;

  useEffect(() => {
    async function fetchLives() {
      try {
        const res = await apiClient.get('/player-lives');
        const data = (res.data || res) as any;
        setLives(data.remainingLives ?? data.lives ?? 3);
      } catch {
        setLives(null);
      }
    }
    fetchLives();
  }, []);

  if (lives === null) return null;

  return (
    <div className="flex items-center gap-0.5" title={`${lives} lives remaining`}>
      {Array.from({ length: maxLives }).map((_, i) => (
        <Heart
          key={i}
          className={`w-4 h-4 ${
            i < lives ? 'text-danger fill-danger' : 'text-gray-300'
          }`}
        />
      ))}
    </div>
  );
}
