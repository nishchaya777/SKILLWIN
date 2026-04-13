import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { ChessEngineService } from './engines/chess-engine.service';
import { GameTimerService } from './game-timer.service';
import { PlayerLivesService } from '../player-lives/player-lives.service';
import { ProgressionService } from '../progression/progression.service';
import {
  ChessGameState,
  ChessTimeControl,
  GameType,
  GameSessionStatus,
  GameResultType,
  GameStateUpdate,
  DEFAULT_CHESS_TIME_CONTROL,
  ELO_K_FACTOR,
  ELO_DEFAULT_RATING,
  GAME_SESSION_TTL_SECONDS,
  XpAction,
} from '@skillwin/shared';
import { PaginationDto } from '../common/dto/pagination.dto';

interface RedisGameState {
  sessionId: string;
  player1Id: string;
  player2Id: string;
  gameType: GameType;
  timeControl: ChessTimeControl;
  chessState: ChessGameState;
  status: GameSessionStatus;
  startedAt: number;
}

@Injectable()
export class GamesService {
  private readonly logger = new Logger(GamesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly chessEngine: ChessEngineService,
    private readonly timerService: GameTimerService,
    private readonly playerLivesService: PlayerLivesService,
    private readonly progressionService: ProgressionService,
  ) {}

  async createSession(
    player1Id: string,
    player2Id: string,
    gameType: GameType = GameType.CHESS,
    timeControl: ChessTimeControl = DEFAULT_CHESS_TIME_CONTROL,
    tournamentId?: string,
    roundNumber?: number,
  ) {
    // Verify neither player has an active session
    const [p1Active, p2Active] = await Promise.all([
      this.redis.getUserActiveSession(player1Id),
      this.redis.getUserActiveSession(player2Id),
    ]);

    if (p1Active) {
      throw new BadRequestException('Player 1 already has an active game session');
    }
    if (p2Active) {
      throw new BadRequestException('Player 2 already has an active game session');
    }

    // Create initial chess state
    const chessState = this.chessEngine.createNewGame();

    // Create the session in the database
    const session = await this.prisma.gameSession.create({
      data: {
        gameType,
        player1Id,
        player2Id,
        tournamentId: tournamentId || undefined,
        roundNumber: roundNumber || undefined,
        status: GameSessionStatus.ACTIVE,
        gameState: chessState as any,
        timeControl: timeControl as any,
        startedAt: new Date(),
      },
    });

    // Store active state in Redis
    const redisState: RedisGameState = {
      sessionId: session.id,
      player1Id,
      player2Id,
      gameType,
      timeControl,
      chessState,
      status: GameSessionStatus.ACTIVE,
      startedAt: Date.now(),
    };

    await Promise.all([
      this.redis.setGameState(session.id, redisState, GAME_SESSION_TTL_SECONDS),
      this.redis.setUserActiveSession(player1Id, session.id),
      this.redis.setUserActiveSession(player2Id, session.id),
      this.timerService.initializeClocks(session.id, player1Id, player2Id, timeControl),
    ]);

    this.logger.log(`Game session created: ${session.id} (${player1Id} vs ${player2Id})`);

    return session;
  }

  async makeMove(
    sessionId: string,
    userId: string,
    moveSAN: string,
    clientMetadata?: Record<string, any>,
  ): Promise<GameStateUpdate> {
    // Get game state from Redis
    const gameState = await this.redis.getGameState<RedisGameState>(sessionId);
    if (!gameState) {
      throw new NotFoundException('Game session not found or expired');
    }

    if (gameState.status !== GameSessionStatus.ACTIVE) {
      throw new BadRequestException('Game is not active');
    }

    const { player1Id, player2Id, chessState, timeControl } = gameState;

    // Validate that the user is a participant
    if (userId !== player1Id && userId !== player2Id) {
      throw new BadRequestException('You are not a participant in this game');
    }

    // Validate turn order
    const playerColor = this.chessEngine.getPlayerColor(userId, player1Id);
    if (playerColor !== chessState.turn) {
      throw new BadRequestException('It is not your turn');
    }

    // Check if player has timed out
    const isTimedOut = await this.timerService.isTimedOut(sessionId, userId);
    if (isTimedOut) {
      // The moving player has lost on time
      const winnerId = userId === player1Id ? player2Id : player1Id;
      await this.endSession(sessionId, winnerId, GameResultType.TIMEOUT);
      return {
        sessionId,
        fen: chessState.fen,
        lastMove: '',
        player1TimeMs: 0,
        player2TimeMs: 0,
        turn: chessState.turn,
        moveNumber: chessState.moveCount,
        isCheck: false,
        isGameOver: true,
        result: GameResultType.TIMEOUT,
        winnerId,
      };
    }

    // Validate and apply the move
    const moveResult = this.chessEngine.validateAndApplyMove(chessState.fen, moveSAN);
    if (!moveResult.valid || !moveResult.newState) {
      throw new BadRequestException(moveResult.error || 'Invalid move');
    }

    const newChessState = moveResult.newState;
    const otherPlayerId = userId === player1Id ? player2Id : player1Id;

    // Record clock switch
    const clocks = await this.timerService.recordMoveAndSwitchClock(
      sessionId,
      userId,
      otherPlayerId,
      timeControl.incrementMs,
    );

    // Determine clock values for player1 and player2
    const player1TimeMs = userId === player1Id ? clocks.movingPlayerTimeMs : clocks.otherPlayerTimeMs;
    const player2TimeMs = userId === player2Id ? clocks.movingPlayerTimeMs : clocks.otherPlayerTimeMs;

    // Persist the move in the database
    const existingMoves = await this.prisma.gameMove.count({ where: { sessionId } });
    const moveNumber = existingMoves + 1;

    await this.prisma.gameMove.create({
      data: {
        sessionId,
        userId,
        moveNumber,
        moveData: { san: moveResult.san, fen: newChessState.fen },
        timeTakenMs: 0, // Will be computed from clock data
        clientMetadata: clientMetadata || undefined,
      },
    });

    // Update Redis state
    gameState.chessState = newChessState;
    await this.redis.setGameState(sessionId, gameState, GAME_SESSION_TTL_SECONDS);

    // Check if game is over
    const gameOverCheck = this.chessEngine.isGameOver(newChessState.fen);

    if (gameOverCheck.over && gameOverCheck.reason) {
      // Determine winner based on result type
      let winnerId: string | undefined;
      if (gameOverCheck.reason === GameResultType.CHECKMATE) {
        // The player who just moved wins
        winnerId = userId;
      }
      // Stalemate and draws have no winner

      await this.endSession(sessionId, winnerId || null, gameOverCheck.reason);

      return {
        sessionId,
        fen: newChessState.fen,
        lastMove: moveResult.san!,
        player1TimeMs,
        player2TimeMs,
        turn: newChessState.turn,
        moveNumber: newChessState.moveCount,
        isCheck: newChessState.isCheck,
        isGameOver: true,
        result: gameOverCheck.reason,
        winnerId,
      };
    }

    return {
      sessionId,
      fen: newChessState.fen,
      lastMove: moveResult.san!,
      player1TimeMs,
      player2TimeMs,
      turn: newChessState.turn,
      moveNumber: newChessState.moveCount,
      isCheck: newChessState.isCheck,
      isGameOver: false,
    };
  }

  async endSession(
    sessionId: string,
    winnerId: string | null,
    resultType: GameResultType,
  ): Promise<void> {
    const gameState = await this.redis.getGameState<RedisGameState>(sessionId);
    if (!gameState) {
      // Fallback to DB if Redis state expired
      this.logger.warn(`Redis state not found for session ${sessionId}, using DB`);
      const dbSession = await this.prisma.gameSession.findUnique({ where: { id: sessionId } });
      if (!dbSession) {
        throw new NotFoundException('Game session not found');
      }
      // Already completed
      if (dbSession.status === GameSessionStatus.COMPLETED) {
        return;
      }
    }

    const player1Id = gameState?.player1Id;
    const player2Id = gameState?.player2Id;

    if (!player1Id || !player2Id) {
      throw new NotFoundException('Cannot determine players for this session');
    }

    const now = new Date();
    const startedAt = gameState ? new Date(gameState.startedAt) : now;
    const durationSeconds = Math.floor((now.getTime() - startedAt.getTime()) / 1000);

    // Update session in the database
    await this.prisma.gameSession.update({
      where: { id: sessionId },
      data: {
        status: GameSessionStatus.COMPLETED,
        winnerId: winnerId || null,
        resultType,
        endedAt: now,
        durationSeconds,
        gameState: gameState?.chessState as any,
      },
    });

    // Update player statistics
    const isDraw = !winnerId;
    const loserId = winnerId
      ? (winnerId === player1Id ? player2Id : player1Id)
      : null;

    // Update User stats for both players
    await this.updatePlayerStats(player1Id, player2Id, winnerId, isDraw);

    // Update ELO rankings
    await this.updateEloRankings(
      player1Id,
      player2Id,
      winnerId,
      isDraw,
      gameState?.gameType || GameType.CHESS,
    );

    // Handle player lives
    await this.handlePlayerLives(player1Id, player2Id, winnerId, isDraw);

    // Award XP and evaluate achievements
    await this.handleProgression(player1Id, player2Id, winnerId, isDraw);

    // Clean up Redis
    await Promise.all([
      this.redis.deleteGameState(sessionId),
      this.redis.deleteUserActiveSession(player1Id),
      this.redis.deleteUserActiveSession(player2Id),
      this.timerService.cleanup(sessionId, player1Id, player2Id),
    ]);

    this.logger.log(
      `Game session ended: ${sessionId} | Result: ${resultType} | Winner: ${winnerId || 'draw'}`,
    );
  }

  async handleResignation(sessionId: string, userId: string): Promise<void> {
    const gameState = await this.redis.getGameState<RedisGameState>(sessionId);
    if (!gameState) {
      throw new NotFoundException('Game session not found or expired');
    }

    if (gameState.status !== GameSessionStatus.ACTIVE) {
      throw new BadRequestException('Game is not active');
    }

    if (userId !== gameState.player1Id && userId !== gameState.player2Id) {
      throw new BadRequestException('You are not a participant in this game');
    }

    const winnerId = userId === gameState.player1Id ? gameState.player2Id : gameState.player1Id;
    await this.endSession(sessionId, winnerId, GameResultType.RESIGNATION);
  }

  async handleDrawAgreement(sessionId: string): Promise<void> {
    const gameState = await this.redis.getGameState<RedisGameState>(sessionId);
    if (!gameState) {
      throw new NotFoundException('Game session not found or expired');
    }

    if (gameState.status !== GameSessionStatus.ACTIVE) {
      throw new BadRequestException('Game is not active');
    }

    await this.endSession(sessionId, null, GameResultType.DRAW_AGREEMENT);
  }

  async handleDisconnect(sessionId: string, disconnectedUserId: string): Promise<void> {
    const gameState = await this.redis.getGameState<RedisGameState>(sessionId);
    if (!gameState) {
      return; // Session already ended or expired
    }

    if (gameState.status !== GameSessionStatus.ACTIVE) {
      return;
    }

    // Mark as abandoned - the disconnected player loses
    const winnerId =
      disconnectedUserId === gameState.player1Id
        ? gameState.player2Id
        : gameState.player1Id;

    await this.endSession(sessionId, winnerId, GameResultType.ABANDONED);
  }

  async handleReconnect(sessionId: string, userId: string): Promise<GameStateUpdate | null> {
    const gameState = await this.redis.getGameState<RedisGameState>(sessionId);
    if (!gameState) {
      return null;
    }

    if (userId !== gameState.player1Id && userId !== gameState.player2Id) {
      return null;
    }

    const { player1Id, player2Id, chessState } = gameState;

    // Get current clock values
    const clocks = await this.timerService.getClocks(sessionId, player1Id, player2Id);

    // Adjust active player's clock for elapsed time
    const activePlayerId = chessState.turn === 'w' ? player1Id : player2Id;
    let player1TimeMs = clocks.p1TimeMs;
    let player2TimeMs = clocks.p2TimeMs;

    if (activePlayerId === player1Id) {
      player1TimeMs = Math.max(0, player1TimeMs - clocks.activePlayerElapsed);
    } else {
      player2TimeMs = Math.max(0, player2TimeMs - clocks.activePlayerElapsed);
    }

    return {
      sessionId,
      fen: chessState.fen,
      lastMove: '',
      player1TimeMs,
      player2TimeMs,
      turn: chessState.turn,
      moveNumber: chessState.moveCount,
      isCheck: chessState.isCheck,
      isGameOver: false,
    };
  }

  async getSessionById(sessionId: string) {
    const session = await this.prisma.gameSession.findUnique({
      where: { id: sessionId },
      include: {
        player1: { select: { id: true, username: true, skillRating: true } },
        player2: { select: { id: true, username: true, skillRating: true } },
        winner: { select: { id: true, username: true } },
      },
    });

    if (!session) {
      throw new NotFoundException('Game session not found');
    }

    return session;
  }

  async getSessionHistory(userId: string, query: PaginationDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where = {
      OR: [{ player1Id: userId }, { player2Id: userId }],
    };

    const [sessions, total] = await Promise.all([
      this.prisma.gameSession.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          player1: { select: { id: true, username: true, skillRating: true } },
          player2: { select: { id: true, username: true, skillRating: true } },
          winner: { select: { id: true, username: true } },
        },
      }),
      this.prisma.gameSession.count({ where }),
    ]);

    return {
      data: sessions,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getSessionMoves(sessionId: string) {
    const session = await this.prisma.gameSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new NotFoundException('Game session not found');
    }

    const moves = await this.prisma.gameMove.findMany({
      where: { sessionId },
      orderBy: { moveNumber: 'asc' },
    });

    return moves;
  }

  // ── Private Helper Methods ─────────────────────────────────────

  private async updatePlayerStats(
    player1Id: string,
    player2Id: string,
    winnerId: string | null,
    isDraw: boolean,
  ): Promise<void> {
    // Update Player 1
    const p1Won = winnerId === player1Id;
    const p1Games = await this.prisma.gameSession.count({
      where: {
        OR: [{ player1Id }, { player2Id: player1Id }],
        status: GameSessionStatus.COMPLETED,
      },
    });
    const p1Wins = await this.prisma.gameSession.count({
      where: {
        winnerId: player1Id,
        status: GameSessionStatus.COMPLETED,
      },
    });

    await this.prisma.user.update({
      where: { id: player1Id },
      data: {
        totalGames: p1Games,
        totalWins: p1Wins,
        winRate: p1Games > 0 ? Math.round((p1Wins / p1Games) * 10000) / 100 : 0,
      },
    });

    // Update Player 2
    const p2Won = winnerId === player2Id;
    const p2Games = await this.prisma.gameSession.count({
      where: {
        OR: [{ player1Id: player2Id }, { player2Id }],
        status: GameSessionStatus.COMPLETED,
      },
    });
    const p2Wins = await this.prisma.gameSession.count({
      where: {
        winnerId: player2Id,
        status: GameSessionStatus.COMPLETED,
      },
    });

    await this.prisma.user.update({
      where: { id: player2Id },
      data: {
        totalGames: p2Games,
        totalWins: p2Wins,
        winRate: p2Games > 0 ? Math.round((p2Wins / p2Games) * 10000) / 100 : 0,
      },
    });
  }

  private async updateEloRankings(
    player1Id: string,
    player2Id: string,
    winnerId: string | null,
    isDraw: boolean,
    gameType: GameType,
  ): Promise<void> {
    // Get or create rankings for both players
    let p1Ranking = await this.prisma.globalRanking.findFirst({
      where: { userId: player1Id, gameType },
    });
    let p2Ranking = await this.prisma.globalRanking.findFirst({
      where: { userId: player2Id, gameType },
    });

    if (!p1Ranking) {
      p1Ranking = await this.prisma.globalRanking.create({
        data: {
          userId: player1Id,
          gameType,
          eloRating: ELO_DEFAULT_RATING,
          totalGames: 0,
          totalWins: 0,
          totalDraws: 0,
        },
      });
    }

    if (!p2Ranking) {
      p2Ranking = await this.prisma.globalRanking.create({
        data: {
          userId: player2Id,
          gameType,
          eloRating: ELO_DEFAULT_RATING,
          totalGames: 0,
          totalWins: 0,
          totalDraws: 0,
        },
      });
    }

    // Calculate new ELO ratings
    const p1Score = isDraw ? 0.5 : (winnerId === player1Id ? 1 : 0);
    const p2Score = isDraw ? 0.5 : (winnerId === player2Id ? 1 : 0);

    const p1NewRating = this.calculateElo(p1Ranking.eloRating, p2Ranking.eloRating, p1Score);
    const p2NewRating = this.calculateElo(p2Ranking.eloRating, p1Ranking.eloRating, p2Score);

    // Determine tiers
    const p1Tier = this.getTierForRating(p1NewRating);
    const p2Tier = this.getTierForRating(p2NewRating);

    // Update rankings
    await Promise.all([
      this.prisma.globalRanking.update({
        where: { id: p1Ranking.id },
        data: {
          eloRating: p1NewRating,
          tier: p1Tier,
          totalGames: { increment: 1 },
          totalWins: winnerId === player1Id ? { increment: 1 } : undefined,
          totalDraws: isDraw ? { increment: 1 } : undefined,
        },
      }),
      this.prisma.globalRanking.update({
        where: { id: p2Ranking.id },
        data: {
          eloRating: p2NewRating,
          tier: p2Tier,
          totalGames: { increment: 1 },
          totalWins: winnerId === player2Id ? { increment: 1 } : undefined,
          totalDraws: isDraw ? { increment: 1 } : undefined,
        },
      }),
    ]);

    // Update skill rating on user profile
    await Promise.all([
      this.prisma.user.update({
        where: { id: player1Id },
        data: { skillRating: p1NewRating },
      }),
      this.prisma.user.update({
        where: { id: player2Id },
        data: { skillRating: p2NewRating },
      }),
    ]);
  }

  private calculateElo(playerRating: number, opponentRating: number, score: number): number {
    const expected = 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
    const newRating = Math.round(playerRating + ELO_K_FACTOR * (score - expected));
    return Math.max(0, newRating); // ELO cannot go below 0
  }

  private getTierForRating(rating: number): string {
    if (rating >= 1800) return 'diamond';
    if (rating >= 1600) return 'platinum';
    if (rating >= 1400) return 'gold';
    if (rating >= 1200) return 'silver';
    return 'bronze';
  }

  private async handlePlayerLives(
    player1Id: string,
    player2Id: string,
    winnerId: string | null,
    isDraw: boolean,
  ): Promise<void> {
    try {
      if (isDraw) {
        await Promise.all([
          this.playerLivesService.recordDraw(player1Id),
          this.playerLivesService.recordDraw(player2Id),
        ]);
      } else if (winnerId) {
        const loserId = winnerId === player1Id ? player2Id : player1Id;
        await Promise.all([
          this.playerLivesService.recordWin(winnerId),
          this.playerLivesService.consumeLife(loserId),
        ]);
      }
    } catch (error: any) {
      // Log but don't fail the game end process
      this.logger.error(`Failed to update player lives: ${error.message}`);
    }
  }

  private async handleProgression(
    player1Id: string,
    player2Id: string,
    winnerId: string | null,
    isDraw: boolean,
  ): Promise<void> {
    try {
      if (isDraw) {
        await Promise.all([
          this.progressionService.awardXp(player1Id, XpAction.GAME_DRAW),
          this.progressionService.awardXp(player2Id, XpAction.GAME_DRAW),
        ]);
      } else if (winnerId) {
        const loserId = winnerId === player1Id ? player2Id : player1Id;
        await Promise.all([
          this.progressionService.awardXp(winnerId, XpAction.GAME_WIN),
          this.progressionService.awardXp(loserId, XpAction.GAME_LOSS),
        ]);
        // Evaluate achievements for the winner
        await this.progressionService.evaluateAchievements(winnerId);
      }
    } catch (error: any) {
      this.logger.error(`Failed to handle progression: ${error.message}`);
    }
  }
}
