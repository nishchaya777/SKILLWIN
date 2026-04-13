export enum GameType {
  CHESS = 'chess',
}

export enum GameSessionStatus {
  WAITING = 'waiting',
  ACTIVE = 'active',
  COMPLETED = 'completed',
  ABANDONED = 'abandoned',
  CANCELLED = 'cancelled',
}

export enum GameResultType {
  CHECKMATE = 'checkmate',
  RESIGNATION = 'resignation',
  TIMEOUT = 'timeout',
  DRAW_AGREEMENT = 'draw_agreement',
  STALEMATE = 'stalemate',
  DRAW_REPETITION = 'draw_repetition',
  DRAW_50_MOVE = 'draw_50_move',
  DRAW_INSUFFICIENT = 'draw_insufficient',
  ABANDONED = 'abandoned',
}

export enum TournamentStatus {
  DRAFT = 'draft',
  REGISTRATION = 'registration',
  ACTIVE = 'active',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum TournamentType {
  SINGLE_ELIMINATION = 'single_elimination',
  SWISS = 'swiss',
}

export enum TournamentEntryStatus {
  REGISTERED = 'registered',
  ACTIVE = 'active',
  ELIMINATED = 'eliminated',
  WITHDRAWN = 'withdrawn',
}

export enum RankTier {
  BRONZE = 'bronze',
  SILVER = 'silver',
  GOLD = 'gold',
  PLATINUM = 'platinum',
  DIAMOND = 'diamond',
}

export enum FraudFlagType {
  RAPID_MOVES = 'rapid_moves',
  ENGINE_CORRELATION = 'engine_correlation',
  TAB_SWITCHING = 'tab_switching',
  FOCUS_LOSS = 'focus_loss',
  TIMING_CONSISTENCY = 'timing_consistency',
  MULTI_ACCOUNT = 'multi_account',
  COLLUSION = 'collusion',
}

export enum FraudSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export interface ChessGameState {
  fen: string;
  pgn: string;
  moveCount: number;
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isDraw: boolean;
  turn: 'w' | 'b';
}

export interface ChessTimeControl {
  initialTimeMs: number;
  incrementMs: number;
  type: 'bullet' | 'blitz' | 'rapid' | 'classical';
}

export interface MakeMovePayload {
  sessionId: string;
  move: string; // SAN notation e.g. "e4", "Nf3", "O-O"
}

export interface GameStateUpdate {
  sessionId: string;
  fen: string;
  lastMove: string;
  player1TimeMs: number;
  player2TimeMs: number;
  turn: 'w' | 'b';
  moveNumber: number;
  isCheck: boolean;
  isGameOver: boolean;
  result?: GameResultType;
  winnerId?: string;
}

export interface MatchPairing {
  player1Id: string;
  player2Id: string;
  isBye?: boolean;
}

export interface RoundStructure {
  roundNumber: number;
  matches: MatchPairing[];
  status: 'pending' | 'active' | 'completed';
}
