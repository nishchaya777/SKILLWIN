'use client';

import { create } from 'zustand';

interface GameState {
  sessionId: string | null;
  fen: string;
  turn: 'w' | 'b';
  playerColor: 'w' | 'b';
  player1TimeMs: number;
  player2TimeMs: number;
  moveHistory: string[];
  moveNumber: number;
  isCheck: boolean;
  isGameOver: boolean;
  result: string | null;
  winnerId: string | null;
}

interface OpponentInfo {
  id: string;
  username: string;
  rating: number;
  avatarUrl?: string;
}

interface MatchmakingState {
  isSearching: boolean;
  currentRange: number;
  waitTimeMs: number;
  queueSize: number;
}

interface GameStoreState {
  game: GameState | null;
  opponent: OpponentInfo | null;
  matchmaking: MatchmakingState;
  drawOfferReceived: boolean;
  opponentDisconnected: boolean;
  disconnectCountdown: number;
}

interface GameStoreActions {
  setGame: (game: GameState) => void;
  updateGameFromServer: (update: any) => void;
  setOpponent: (opponent: OpponentInfo | null) => void;
  setMatchmaking: (state: Partial<MatchmakingState>) => void;
  setDrawOfferReceived: (val: boolean) => void;
  setOpponentDisconnected: (val: boolean, countdown?: number) => void;
  addMove: (san: string) => void;
  endGame: (result: string, winnerId: string | null) => void;
  resetGame: () => void;
  resetMatchmaking: () => void;
}

const initialMatchmaking: MatchmakingState = {
  isSearching: false,
  currentRange: 0,
  waitTimeMs: 0,
  queueSize: 0,
};

export const useGameStore = create<GameStoreState & GameStoreActions>()((set) => ({
  game: null,
  opponent: null,
  matchmaking: initialMatchmaking,
  drawOfferReceived: false,
  opponentDisconnected: false,
  disconnectCountdown: 0,

  setGame: (game) => set({ game }),

  updateGameFromServer: (update) =>
    set((state) => ({
      game: state.game
        ? {
            ...state.game,
            fen: update.fen || state.game.fen,
            turn: update.turn || state.game.turn,
            player1TimeMs: update.player1TimeMs ?? state.game.player1TimeMs,
            player2TimeMs: update.player2TimeMs ?? state.game.player2TimeMs,
            moveNumber: update.moveNumber ?? state.game.moveNumber,
            isCheck: update.isCheck ?? state.game.isCheck,
            isGameOver: update.isGameOver ?? state.game.isGameOver,
            result: update.result || state.game.result,
            winnerId: update.winnerId || state.game.winnerId,
            moveHistory: update.lastMove
              ? [...state.game.moveHistory, update.lastMove]
              : state.game.moveHistory,
          }
        : null,
    })),

  setOpponent: (opponent) => set({ opponent }),

  setMatchmaking: (partial) =>
    set((state) => ({ matchmaking: { ...state.matchmaking, ...partial } })),

  setDrawOfferReceived: (val) => set({ drawOfferReceived: val }),

  setOpponentDisconnected: (val, countdown = 60) =>
    set({ opponentDisconnected: val, disconnectCountdown: countdown }),

  addMove: (san) =>
    set((state) => ({
      game: state.game
        ? { ...state.game, moveHistory: [...state.game.moveHistory, san] }
        : null,
    })),

  endGame: (result, winnerId) =>
    set((state) => ({
      game: state.game
        ? { ...state.game, isGameOver: true, result, winnerId }
        : null,
    })),

  resetGame: () =>
    set({
      game: null,
      opponent: null,
      drawOfferReceived: false,
      opponentDisconnected: false,
      disconnectCountdown: 0,
    }),

  resetMatchmaking: () => set({ matchmaking: initialMatchmaking }),
}));
