'use client';

import { useEffect, useRef } from 'react';
import { useAuthStore } from '@/stores/auth-store';
import { useGameStore } from '@/stores/game-store';
import { socketManager } from '@/lib/socket-manager';

export function useGameSocket(sessionId: string | null) {
  const { accessToken } = useAuthStore();
  const {
    updateGameFromServer, setGame, setOpponent,
    setDrawOfferReceived, setOpponentDisconnected, endGame,
  } = useGameStore();
  const connectedRef = useRef(false);

  useEffect(() => {
    if (!accessToken || !sessionId || connectedRef.current) return;

    const socket = socketManager.connect('/game', accessToken);
    connectedRef.current = true;

    // Join the game room
    socket.emit('game:reconnect', { sessionId });

    socket.on('game:state', (data: any) => {
      setGame({
        sessionId: data.sessionId || sessionId,
        fen: data.fen,
        turn: data.turn,
        playerColor: data.playerColor,
        player1TimeMs: data.player1TimeMs,
        player2TimeMs: data.player2TimeMs,
        moveHistory: data.moveHistory || [],
        moveNumber: data.moveNumber || 1,
        isCheck: data.isCheck || false,
        isGameOver: data.isGameOver || false,
        result: data.result || null,
        winnerId: data.winnerId || null,
      });

      if (data.opponent) {
        setOpponent({
          id: data.opponent.id,
          username: data.opponent.username,
          rating: data.opponent.rating || 1000,
          avatarUrl: data.opponent.avatarUrl,
        });
      }
    });

    socket.on('game:move', (data: any) => {
      updateGameFromServer({
        fen: data.fen,
        turn: data.turn,
        player1TimeMs: data.player1TimeMs,
        player2TimeMs: data.player2TimeMs,
        moveNumber: data.moveNumber,
        isCheck: data.isCheck,
        lastMove: data.san,
      });
    });

    socket.on('game:end', (data: any) => {
      endGame(data.result, data.winnerId);
      updateGameFromServer({
        fen: data.fen,
        isGameOver: true,
        result: data.result,
        winnerId: data.winnerId,
      });
    });

    socket.on('game:draw_offered', () => {
      setDrawOfferReceived(true);
    });

    socket.on('game:draw_declined', () => {
      setDrawOfferReceived(false);
    });

    socket.on('game:opponent_disconnected', (data: any) => {
      setOpponentDisconnected(true, data.timeoutSeconds || 60);
    });

    socket.on('game:opponent_reconnected', () => {
      setOpponentDisconnected(false);
    });

    socket.on('game:invalid_move', (data: any) => {
      console.warn('[Game] Invalid move:', data.message);
    });

    return () => {
      socketManager.disconnect('/game');
      connectedRef.current = false;
    };
  }, [accessToken, sessionId, setGame, setOpponent, updateGameFromServer, endGame, setDrawOfferReceived, setOpponentDisconnected]);

  function makeMove(from: string, to: string, promotion?: string) {
    const socket = socketManager.getSocket('/game');
    if (socket) {
      socket.emit('game:move', { sessionId, from, to, promotion });
    }
  }

  function resign() {
    const socket = socketManager.getSocket('/game');
    if (socket) {
      socket.emit('game:resign', { sessionId });
    }
  }

  function offerDraw() {
    const socket = socketManager.getSocket('/game');
    if (socket) {
      socket.emit('game:draw_offer', { sessionId });
    }
  }

  function acceptDraw() {
    const socket = socketManager.getSocket('/game');
    if (socket) {
      socket.emit('game:draw_accept', { sessionId });
    }
  }

  function declineDraw() {
    const socket = socketManager.getSocket('/game');
    if (socket) {
      socket.emit('game:draw_decline', { sessionId });
    }
    setDrawOfferReceived(false);
  }

  return { makeMove, resign, offerDraw, acceptDraw, declineDraw };
}
