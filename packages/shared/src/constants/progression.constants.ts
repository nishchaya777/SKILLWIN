// ── Life Purchase ───────────────────────────────────────────────
export const LIFE_PURCHASE_PRICE = 49;
export const LIFE_PURCHASE_MAX_PER_WEEK = 1;
export const LIFE_PURCHASE_CURRENCY = 'INR';

// ── Achievement Codes ───────────────────────────────────────────
export enum AchievementCode {
  FIRST_WIN = 'first_win',
  FIRST_GAME = 'first_game',
  CENTURION = 'centurion',
  VETERAN = 'veteran',
  STREAK_3 = 'streak_3',
  STREAK_5 = 'streak_5',
  STREAK_10 = 'streak_10',
  TOURNAMENT_PLAYER = 'tournament_player',
  TOURNAMENT_WINNER = 'tournament_winner',
  PROPERTY_WINNER = 'property_winner',
  SILVER_RANK = 'silver_rank',
  GOLD_RANK = 'gold_rank',
  PLATINUM_RANK = 'platinum_rank',
  DIAMOND_RANK = 'diamond_rank',
  QUICK_WIN = 'quick_win',
  MARATHON = 'marathon',
  COMEBACK_KING = 'comeback_king',
  SOCIAL_BUTTERFLY = 'social_butterfly',
  LEVEL_10 = 'level_10',
  LEVEL_25 = 'level_25',
}

// ── XP Awards ────────────────────────────────────────────────────
export enum XpAction {
  GAME_WIN = 'game_win',
  GAME_DRAW = 'game_draw',
  GAME_LOSS = 'game_loss',
  TOURNAMENT_JOIN = 'tournament_join',
  TOURNAMENT_WIN = 'tournament_win',
  ACHIEVEMENT_UNLOCK = 'achievement_unlock',
}

export const XP_AWARDS: Record<XpAction, number> = {
  [XpAction.GAME_WIN]: 50,
  [XpAction.GAME_DRAW]: 20,
  [XpAction.GAME_LOSS]: 10,
  [XpAction.TOURNAMENT_JOIN]: 25,
  [XpAction.TOURNAMENT_WIN]: 250,
  [XpAction.ACHIEVEMENT_UNLOCK]: 100,
};

// ── Level Thresholds ─────────────────────────────────────────────
// XP required to reach each level (cumulative)
// Level 1: 0, Level 2: 100, Level 3: 250, ...
// Formula: base * level^1.5 (rounded)
function generateLevelThresholds(maxLevel: number): number[] {
  const thresholds: number[] = [0]; // Level 1 = 0 XP
  const base = 60;
  for (let level = 2; level <= maxLevel; level++) {
    thresholds.push(Math.round(base * Math.pow(level, 1.5)));
  }
  return thresholds;
}

export const LEVEL_THRESHOLDS = generateLevelThresholds(100);
export const MAX_LEVEL = 100;

// ── GST & TDS Constants ──────────────────────────────────────────
export const GST_RATE = 28; // 28% GST on entry fees
export const TDS_RATE = 30; // 30% TDS on net winnings (Section 194BA)
