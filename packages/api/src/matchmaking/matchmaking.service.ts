import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { GamesService } from '../games/games.service';
import { PlayerLivesService } from '../player-lives/player-lives.service';
import {
  GameType,
  ChessTimeControl,
  DEFAULT_CHESS_TIME_CONTROL,
  ELO_DEFAULT_RATING,
  MATCHMAKING_RATING_RANGE_INITIAL,
  MATCHMAKING_RATING_RANGE_MAX,
  MATCHMAKING_EXPAND_STEP,
  MATCHMAKING_EXPAND_INTERVAL_MS,
} from '@skillwin/shared';

interface QueueEntry {
  userId: string;
  rating: number;
  gameType: GameType;
  timeControl: ChessTimeControl;
  joinedAt: number;
  currentRange: number;
}

@Injectable()
export class MatchmakingService {
  private readonly logger = new Logger(MatchmakingService.name);
  private expandTimers = new Map<string, NodeJS.Timeout>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly gamesService: GamesService,
    private readonly playerLivesService: PlayerLivesService,
  ) {}

  async joinQueue(
    userId: string,
    gameType: GameType = GameType.CHESS,
    timeControl: ChessTimeControl = DEFAULT_CHESS_TIME_CONTROL,
  ): Promise<{ matched: boolean; sessionId?: string; opponentId?: string }> {
    // Check if user already has an active session
    const activeSession = await this.redis.getUserActiveSession(userId);
    if (activeSession) {
      throw new BadRequestException('You already have an active game session');
    }

    // Check if user has lives remaining
    const canPlay = await this.playerLivesService.canPlay(userId);
    if (!canPlay) {
      throw new BadRequestException('No lives remaining. Wait for weekly reset or earn more by winning.');
    }

    // Get user's rating
    const ranking = await this.prisma.globalRanking.findFirst({
      where: { userId, gameType },
    });
    const rating = ranking?.eloRating || ELO_DEFAULT_RATING;

    // Try to find a match immediately
    const matchedUserId = await this.redis.findMatchInRange(
      gameType,
      rating - MATCHMAKING_RATING_RANGE_INITIAL,
      rating + MATCHMAKING_RATING_RANGE_INITIAL,
      userId,
    );

    if (matchedUserId) {
      // Remove both players from queue
      await this.redis.removeFromMatchQueue(gameType, matchedUserId);

      // Create game session
      const session = await this.gamesService.createSession(
        userId,
        matchedUserId,
        gameType,
        timeControl,
      );

      this.logger.log(`Match found: ${userId} vs ${matchedUserId} → session ${session.id}`);

      return { matched: true, sessionId: session.id, opponentId: matchedUserId };
    }

    // No match found — add to queue
    await this.redis.addToMatchQueue(gameType, userId, rating);

    // Store queue entry metadata
    const entry: QueueEntry = {
      userId,
      rating,
      gameType,
      timeControl,
      joinedAt: Date.now(),
      currentRange: MATCHMAKING_RATING_RANGE_INITIAL,
    };
    await this.redis.set(`matchentry:${userId}`, JSON.stringify(entry), 600);

    // Start range expansion timer
    this.startExpansionTimer(userId, gameType, rating);

    this.logger.log(`User ${userId} joined queue (rating: ${rating}, type: ${gameType})`);

    return { matched: false };
  }

  async leaveQueue(userId: string, gameType: GameType = GameType.CHESS): Promise<void> {
    await this.redis.removeFromMatchQueue(gameType, userId);
    await this.redis.del(`matchentry:${userId}`);
    this.stopExpansionTimer(userId);
    this.logger.log(`User ${userId} left queue`);
  }

  async expandSearch(userId: string): Promise<{ matched: boolean; sessionId?: string; opponentId?: string } | null> {
    const entryStr = await this.redis.get(`matchentry:${userId}`);
    if (!entryStr) return null;

    const entry: QueueEntry = JSON.parse(entryStr);
    const newRange = Math.min(entry.currentRange + MATCHMAKING_EXPAND_STEP, MATCHMAKING_RATING_RANGE_MAX);

    // Try to find match with expanded range
    const matchedUserId = await this.redis.findMatchInRange(
      entry.gameType,
      entry.rating - newRange,
      entry.rating + newRange,
      userId,
    );

    if (matchedUserId) {
      // Remove both from queue
      await Promise.all([
        this.redis.removeFromMatchQueue(entry.gameType, userId),
        this.redis.removeFromMatchQueue(entry.gameType, matchedUserId),
        this.redis.del(`matchentry:${userId}`),
        this.redis.del(`matchentry:${matchedUserId}`),
      ]);
      this.stopExpansionTimer(userId);
      this.stopExpansionTimer(matchedUserId);

      const session = await this.gamesService.createSession(
        userId,
        matchedUserId,
        entry.gameType,
        entry.timeControl,
      );

      this.logger.log(`Expanded match found: ${userId} vs ${matchedUserId} (range: ${newRange})`);

      return { matched: true, sessionId: session.id, opponentId: matchedUserId };
    }

    // Update range in entry
    entry.currentRange = newRange;
    await this.redis.set(`matchentry:${userId}`, JSON.stringify(entry), 600);

    // Stop if max range reached
    if (newRange >= MATCHMAKING_RATING_RANGE_MAX) {
      this.stopExpansionTimer(userId);
    }

    return null;
  }

  async getQueueStatus(userId: string, gameType: GameType = GameType.CHESS) {
    const entryStr = await this.redis.get(`matchentry:${userId}`);
    const queueSize = await this.redis.getMatchQueueSize(gameType);

    if (!entryStr) {
      return { inQueue: false, queueSize };
    }

    const entry: QueueEntry = JSON.parse(entryStr);
    const waitTimeMs = Date.now() - entry.joinedAt;

    return {
      inQueue: true,
      rating: entry.rating,
      currentRange: entry.currentRange,
      waitTimeMs,
      queueSize,
    };
  }

  private startExpansionTimer(userId: string, gameType: GameType, rating: number): void {
    this.stopExpansionTimer(userId);

    const timer = setInterval(async () => {
      try {
        const result = await this.expandSearch(userId);
        if (result?.matched) {
          this.stopExpansionTimer(userId);
        }
      } catch (error: any) {
        this.logger.error(`Expansion error for ${userId}: ${error.message}`);
      }
    }, MATCHMAKING_EXPAND_INTERVAL_MS);

    this.expandTimers.set(userId, timer);
  }

  private stopExpansionTimer(userId: string): void {
    const timer = this.expandTimers.get(userId);
    if (timer) {
      clearInterval(timer);
      this.expandTimers.delete(userId);
    }
  }
}
