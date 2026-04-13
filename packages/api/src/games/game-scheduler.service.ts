import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class GameSchedulerService {
  private readonly logger = new Logger(GameSchedulerService.name);
  private timeoutChecks = new Map<string, NodeJS.Timeout>();
  private disconnectTimeouts = new Map<string, NodeJS.Timeout>();

  constructor(private readonly redis: RedisService) {}

  scheduleTimeoutCheck(
    sessionId: string,
    playerId: string,
    remainingMs: number,
    onTimeout: () => Promise<void>,
  ): void {
    const key = `${sessionId}:${playerId}`;
    this.cancelTimeoutCheck(sessionId, playerId);

    // Schedule check slightly after the expected timeout
    const timer = setTimeout(async () => {
      try {
        await onTimeout();
      } catch (error: any) {
        this.logger.error(`Timeout handler error for ${key}: ${error.message}`);
      }
      this.timeoutChecks.delete(key);
    }, remainingMs + 500); // 500ms buffer for clock drift

    this.timeoutChecks.set(key, timer);
  }

  cancelTimeoutCheck(sessionId: string, playerId: string): void {
    const key = `${sessionId}:${playerId}`;
    const existing = this.timeoutChecks.get(key);
    if (existing) {
      clearTimeout(existing);
      this.timeoutChecks.delete(key);
    }
  }

  cancelAllTimeoutChecks(sessionId: string, player1Id: string, player2Id: string): void {
    this.cancelTimeoutCheck(sessionId, player1Id);
    this.cancelTimeoutCheck(sessionId, player2Id);
  }

  scheduleDisconnectTimeout(
    sessionId: string,
    userId: string,
    timeoutMs: number,
    onDisconnectTimeout: () => Promise<void>,
  ): void {
    const key = `${sessionId}:${userId}:disconnect`;
    this.cancelDisconnectTimeout(sessionId, userId);

    const timer = setTimeout(async () => {
      try {
        await onDisconnectTimeout();
      } catch (error: any) {
        this.logger.error(`Disconnect timeout handler error for ${key}: ${error.message}`);
      }
      this.disconnectTimeouts.delete(key);
    }, timeoutMs);

    this.disconnectTimeouts.set(key, timer);
  }

  cancelDisconnectTimeout(sessionId: string, userId: string): void {
    const key = `${sessionId}:${userId}:disconnect`;
    const existing = this.disconnectTimeouts.get(key);
    if (existing) {
      clearTimeout(existing);
      this.disconnectTimeouts.delete(key);
    }
  }

  cleanupSession(sessionId: string, player1Id: string, player2Id: string): void {
    this.cancelAllTimeoutChecks(sessionId, player1Id, player2Id);
    this.cancelDisconnectTimeout(sessionId, player1Id);
    this.cancelDisconnectTimeout(sessionId, player2Id);
  }
}
