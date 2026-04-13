'use client';

import { useState } from 'react';
import { Swords, Clock, X, Loader2 } from 'lucide-react';
import { useGameStore } from '@/stores/game-store';
import { useMatchmakingSocket } from '@/hooks/use-matchmaking-socket';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api-client';

const TIME_CONTROLS = [
  { id: 'bullet_1_0', label: 'Bullet', time: '1+0', description: '1 minute, no increment' },
  { id: 'blitz_3_2', label: 'Blitz', time: '3+2', description: '3 minutes, 2s increment' },
  { id: 'rapid_10_5', label: 'Rapid', time: '10+5', description: '10 minutes, 5s increment' },
];

export default function PlayPage() {
  const { matchmaking } = useGameStore();
  const { joinQueue, leaveQueue } = useMatchmakingSocket();
  const [selectedTime, setSelectedTime] = useState('blitz_3_2');
  const [livesCount, setLivesCount] = useState<number | null>(null);
  const [checkingLives, setCheckingLives] = useState(false);

  async function handleFindMatch() {
    setCheckingLives(true);
    try {
      const res = await apiClient.get('/player-lives');
      const data = (res.data || res) as any;
      const lives = data.remainingLives ?? data.lives ?? 3;
      setLivesCount(lives);

      if (lives <= 0) {
        toast.error('No lives remaining! Wait for weekly reset or earn more by winning.');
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
      <h1 className="text-2xl font-bold text-gray-900">Play Chess</h1>

      {!matchmaking.isSearching && (
        <div className="space-y-3">
          <p className="text-sm font-medium text-gray-700">Select Time Control</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {TIME_CONTROLS.map((tc) => (
              <button
                key={tc.id}
                onClick={() => setSelectedTime(tc.id)}
                className={`p-4 rounded-xl border-2 text-left transition-all ${
                  selectedTime === tc.id
                    ? 'border-primary bg-primary-50/30 shadow-sm'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Clock className="w-4 h-4 text-gray-500" />
                  <span className="font-bold text-gray-900">{tc.time}</span>
                </div>
                <p className="text-sm font-semibold text-gray-800">{tc.label}</p>
                <p className="text-xs text-gray-500 mt-0.5">{tc.description}</p>
              </button>
            ))}
          </div>

          <Button className="w-full mt-4" onClick={handleFindMatch} isLoading={checkingLives}>
            <Swords className="w-5 h-5 mr-2" />
            Find Match
          </Button>
        </div>
      )}

      {matchmaking.isSearching && (
        <Card className="border-primary-100">
          <CardContent className="py-8 text-center">
            <div className="flex justify-center mb-4">
              <div className="relative">
                <Loader2 className="w-16 h-16 text-primary animate-spin" />
                <Swords className="w-6 h-6 text-primary absolute inset-0 m-auto" />
              </div>
            </div>
            <h2 className="text-lg font-bold text-gray-900 mb-1">Finding Opponent...</h2>
            <p className="text-sm text-gray-500 mb-4">
              {selectedTime.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())}
            </p>

            <div className="flex items-center justify-center gap-6 text-sm text-gray-600 mb-6">
              {waitSeconds > 0 && (
                <div>
                  <span className="font-medium">{waitSeconds}s</span>
                  <span className="text-gray-400 ml-1">elapsed</span>
                </div>
              )}
              {matchmaking.currentRange > 0 && (
                <div>
                  <span className="font-medium">&plusmn;{matchmaking.currentRange}</span>
                  <span className="text-gray-400 ml-1">rating range</span>
                </div>
              )}
              {matchmaking.queueSize > 0 && (
                <div>
                  <span className="font-medium">{matchmaking.queueSize}</span>
                  <span className="text-gray-400 ml-1">in queue</span>
                </div>
              )}
            </div>

            <Button variant="outline" onClick={handleCancel}>
              <X className="w-4 h-4 mr-1.5" />
              Cancel
            </Button>
          </CardContent>
        </Card>
      )}

      {!matchmaking.isSearching && (
        <div className="grid grid-cols-2 gap-3 mt-4">
          <Card>
            <CardContent className="py-4 text-center">
              <p className="text-2xl font-bold text-primary">
                {livesCount !== null ? livesCount : '--'}
              </p>
              <p className="text-xs text-gray-500 uppercase">Lives Remaining</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="py-4 text-center">
              <p className="text-2xl font-bold text-gray-900">Chess</p>
              <p className="text-xs text-gray-500 uppercase">Game Type</p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
