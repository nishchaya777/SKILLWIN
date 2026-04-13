import { ChessTimeControl } from '../types/game.types';

// ── Chess Time Controls ─────────────────────────────────────────
export const CHESS_TIME_CONTROLS: Record<string, ChessTimeControl> = {
  bullet_1_0: { initialTimeMs: 60_000, incrementMs: 0, type: 'bullet' },
  bullet_2_1: { initialTimeMs: 120_000, incrementMs: 1_000, type: 'bullet' },
  blitz_3_2: { initialTimeMs: 180_000, incrementMs: 2_000, type: 'blitz' },
  blitz_5_3: { initialTimeMs: 300_000, incrementMs: 3_000, type: 'blitz' },
  rapid_10_5: { initialTimeMs: 600_000, incrementMs: 5_000, type: 'rapid' },
  rapid_15_10: { initialTimeMs: 900_000, incrementMs: 10_000, type: 'rapid' },
};

export const DEFAULT_CHESS_TIME_CONTROL: ChessTimeControl = CHESS_TIME_CONTROLS.rapid_10_5;

// ── ELO & Matchmaking ───────────────────────────────────────────
export const ELO_K_FACTOR = 32;
export const ELO_DEFAULT_RATING = 1000;
export const MATCHMAKING_RATING_RANGE_INITIAL = 100;
export const MATCHMAKING_RATING_RANGE_MAX = 400;
export const MATCHMAKING_EXPAND_INTERVAL_MS = 10_000; // Expand search every 10s
export const MATCHMAKING_EXPAND_STEP = 50; // Expand by 50 rating each interval

// ── Player Lives ────────────────────────────────────────────────
export const MAX_LIVES_PER_WEEK = 3;
export const STREAK_FOR_EXTRA_LIFE = 3;
export const MAX_EXTRA_LIVES = 2;

// ── Timers & Timeouts ───────────────────────────────────────────
export const DISCONNECT_TIMEOUT_MS = 60_000; // 60s to reconnect
export const TIMER_WARNING_THRESHOLD_MS = 30_000; // Warn at 30s remaining
export const GAME_SESSION_TTL_SECONDS = 7200; // 2 hours max game duration in Redis

// ── Anti-Cheat Thresholds ───────────────────────────────────────
export const CHEAT_SCORE_FLAG_THRESHOLD = 60;
export const RAPID_MOVE_THRESHOLD_MS = 1500; // Moves under 1.5s in complex positions
export const TAB_SWITCH_THRESHOLD = 5; // Total tab switches per game
export const TIMING_CONSISTENCY_THRESHOLD = 0.15; // Very low variance = suspicious

// ── Rank Tier Thresholds ────────────────────────────────────────
export const RANK_TIER_THRESHOLDS = {
  bronze: 0,
  silver: 1200,
  gold: 1400,
  platinum: 1600,
  diamond: 1800,
};
