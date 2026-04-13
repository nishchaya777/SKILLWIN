'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/auth-store';
import { useGameStore } from '@/stores/game-store';
import { socketManager } from '@/lib/socket-manager';

export function useMatchmakingSocket() {
  const router = useRouter();
  const { accessToken } = useAuthStore();
  const { setMatchmaking, setGame, setOpponent, resetMatchmaking } = useGameStore();
  const connectedRef = useRef(false);

  useEffect(() => {
    if (!accessToken || connectedRef.current) return;

    const socket = socketManager.connect('/matchmaking', accessToken);
    connectedRef.current = true;

    socket.on('queue:matched', (data: any) => {
      resetMatchmaking();

      setGame({
        sessionId: data.sessionId,
        fen: data.fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        turn: 'w',
        playerColor: data.playerColor,
        player1TimeMs: data.timeControl?.initialTimeMs || 600000,
        player2TimeMs: data.timeControl?.initialTimeMs || 600000,
        moveHistory: [],
        moveNumber: 1,
        isCheck: false,
        isGameOver: false,
        result: null,
        winnerId: null,
      });

      setOpponent({
        id: data.opponent?.id || '',
        username: data.opponent?.username || 'Opponent',
        rating: data.opponent?.rating || 1000,
        avatarUrl: data.opponent?.avatarUrl,
      });

      router.push(`/game/${data.sessionId}`);
    });

    socket.on('queue:status', (data: any) => {
      setMatchmaking({
        currentRange: data.ratingRange || 0,
        waitTimeMs: data.waitTimeMs || 0,
        queueSize: data.queueSize || 0,
      });
    });

    socket.on('error', (data: any) => {
      console.error('[Matchmaking] Error:', data.message);
      resetMatchmaking();
    });

    return () => {
      socketManager.disconnect('/matchmaking');
      connectedRef.current = false;
    };
  }, [accessToken, setMatchmaking, setGame, setOpponent, resetMatchmaking, router]);

  function joinQueue(gameType: string, timeControl: string) {
    const socket = socketManager.getSocket('/matchmaking');
    if (socket) {
      setMatchmaking({ isSearching: true, currentRange: 0, waitTimeMs: 0 });
      socket.emit('queue:join', { gameType, timeControl });
    }
  }

  function leaveQueue() {
    const socket = socketManager.getSocket('/matchmaking');
    if (socket) {
      socket.emit('queue:leave');
    }
    resetMatchmaking();
  }

  return { joinQueue, leaveQueue };
}
