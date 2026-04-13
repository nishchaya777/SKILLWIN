import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { ChessTimeControl } from '@skillwin/shared';

@Injectable()
export class GameTimerService {
  private readonly logger = new Logger(GameTimerService.name);

  constructor(private readonly redis: RedisService) {}

  async initializeClocks(
    sessionId: string,
    player1Id: string,
    player2Id: string,
    timeControl: ChessTimeControl,
  ): Promise<void> {
    await Promise.all([
      this.redis.setPlayerClock(sessionId, player1Id, timeControl.initialTimeMs),
      this.redis.setPlayerClock(sessionId, player2Id, timeControl.initialTimeMs),
      this.redis.setLastMoveTimestamp(sessionId, Date.now()),
    ]);
    this.logger.debug(`Clocks initialized for session ${sessionId}: ${timeControl.initialTimeMs}ms each`);
  }

  async recordMoveAndSwitchClock(
    sessionId: string,
    movingPlayerId: string,
    otherPlayerId: string,
    incrementMs: number,
  ): Promise<{ movingPlayerTimeMs: number; otherPlayerTimeMs: number }> {
    const lastMoveTs = await this.redis.getLastMoveTimestamp(sessionId);
    const now = Date.now();
    const elapsed = lastMoveTs ? now - lastMoveTs : 0;

    // Deduct elapsed time from the moving player's clock
    let movingClock = (await this.redis.getPlayerClock(sessionId, movingPlayerId)) || 0;
    movingClock = Math.max(0, movingClock - elapsed + incrementMs);

    const otherClock = (await this.redis.getPlayerClock(sessionId, otherPlayerId)) || 0;

    // Update Redis
    await Promise.all([
      this.redis.setPlayerClock(sessionId, movingPlayerId, movingClock),
      this.redis.setLastMoveTimestamp(sessionId, now),
    ]);

    return { movingPlayerTimeMs: movingClock, otherPlayerTimeMs: otherClock };
  }

  async getClocks(
    sessionId: string,
    player1Id: string,
    player2Id: string,
  ): Promise<{ p1TimeMs: number; p2TimeMs: number; activePlayerElapsed: number }> {
    const [p1, p2, lastMove] = await Promise.all([
      this.redis.getPlayerClock(sessionId, player1Id),
      this.redis.getPlayerClock(sessionId, player2Id),
      this.redis.getLastMoveTimestamp(sessionId),
    ]);

    const elapsed = lastMove ? Date.now() - lastMove : 0;
    return {
      p1TimeMs: p1 || 0,
      p2TimeMs: p2 || 0,
      activePlayerElapsed: elapsed,
    };
  }

  async isTimedOut(sessionId: string, playerId: string): Promise<boolean> {
    const clock = await this.redis.getPlayerClock(sessionId, playerId);
    if (clock === null) return false;

    const lastMove = await this.redis.getLastMoveTimestamp(sessionId);
    const elapsed = lastMove ? Date.now() - lastMove : 0;

    return (clock - elapsed) <= 0;
  }

  async cleanup(sessionId: string, player1Id: string, player2Id: string): Promise<void> {
    await this.redis.deleteClocks(sessionId, player1Id, player2Id);
  }
}
