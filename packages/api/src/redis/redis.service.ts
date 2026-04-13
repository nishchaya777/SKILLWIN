import { Injectable, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly client: Redis;
  private readonly logger = new Logger(RedisService.name);

  constructor(private configService: ConfigService) {
    this.client = new Redis(this.configService.get<string>('redis.url', 'redis://localhost:6379'));
    this.client.on('connect', () => this.logger.log('Connected to Redis'));
    this.client.on('error', (err) => this.logger.error('Redis error', err.message));
  }

  async onModuleDestroy() {
    await this.client.quit();
  }

  // ── Refresh Token Operations ──

  async setRefreshToken(userId: string, tokenId: string, token: string, ttlSeconds: number): Promise<void> {
    await this.client.set(`rt:${userId}:${tokenId}`, token, 'EX', ttlSeconds);
  }

  async getRefreshToken(userId: string, tokenId: string): Promise<string | null> {
    return this.client.get(`rt:${userId}:${tokenId}`);
  }

  async deleteRefreshToken(userId: string, tokenId: string): Promise<void> {
    await this.client.del(`rt:${userId}:${tokenId}`);
  }

  async deleteAllUserTokens(userId: string): Promise<void> {
    const keys = await this.client.keys(`rt:${userId}:*`);
    if (keys.length > 0) {
      await this.client.del(...keys);
    }
  }

  // ── OTP Operations ──

  async setOtp(phone: string, otp: string, ttlSeconds: number = 300): Promise<void> {
    await this.client.set(`otp:${phone}`, otp, 'EX', ttlSeconds);
  }

  async getOtp(phone: string): Promise<string | null> {
    return this.client.get(`otp:${phone}`);
  }

  async deleteOtp(phone: string): Promise<void> {
    await this.client.del(`otp:${phone}`);
  }

  // ── Generic Operations ──

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.client.set(key, value, 'EX', ttlSeconds);
    } else {
      await this.client.set(key, value);
    }
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  // ── Game State Operations ─────────────────────────────────────

  async setGameState(sessionId: string, state: object, ttlSeconds: number = 3600): Promise<void> {
    await this.client.set(`game:${sessionId}`, JSON.stringify(state), 'EX', ttlSeconds);
  }

  async getGameState<T = any>(sessionId: string): Promise<T | null> {
    const data = await this.client.get(`game:${sessionId}`);
    return data ? JSON.parse(data) : null;
  }

  async deleteGameState(sessionId: string): Promise<void> {
    await this.client.del(`game:${sessionId}`);
  }

  // ── Player Clock Operations ───────────────────────────────────

  async setPlayerClock(sessionId: string, playerId: string, remainingMs: number): Promise<void> {
    await this.client.set(`clock:${sessionId}:${playerId}`, remainingMs.toString(), 'EX', 7200);
  }

  async getPlayerClock(sessionId: string, playerId: string): Promise<number | null> {
    const val = await this.client.get(`clock:${sessionId}:${playerId}`);
    return val ? parseInt(val, 10) : null;
  }

  async setLastMoveTimestamp(sessionId: string, timestamp: number): Promise<void> {
    await this.client.set(`clock:${sessionId}:lastmove`, timestamp.toString(), 'EX', 7200);
  }

  async getLastMoveTimestamp(sessionId: string): Promise<number | null> {
    const val = await this.client.get(`clock:${sessionId}:lastmove`);
    return val ? parseInt(val, 10) : null;
  }

  async deleteClocks(sessionId: string, player1Id: string, player2Id: string): Promise<void> {
    await this.client.del(
      `clock:${sessionId}:${player1Id}`,
      `clock:${sessionId}:${player2Id}`,
      `clock:${sessionId}:lastmove`,
    );
  }

  // ── Matchmaking Queue Operations ─────────────────────────────

  async addToMatchQueue(gameType: string, userId: string, rating: number): Promise<void> {
    await this.client.zadd(`matchq:${gameType}`, rating, userId);
  }

  async removeFromMatchQueue(gameType: string, userId: string): Promise<void> {
    await this.client.zrem(`matchq:${gameType}`, userId);
  }

  async findMatchInRange(gameType: string, minRating: number, maxRating: number, excludeUserId: string): Promise<string | null> {
    const results = await this.client.zrangebyscore(`matchq:${gameType}`, minRating, maxRating, 'LIMIT', 0, 10);
    const match = results.find((id) => id !== excludeUserId);
    return match || null;
  }

  async getMatchQueueSize(gameType: string): Promise<number> {
    return this.client.zcard(`matchq:${gameType}`);
  }

  // ── Active Session Tracking ───────────────────────────────────

  async setUserActiveSession(userId: string, sessionId: string): Promise<void> {
    await this.client.set(`active:${userId}`, sessionId, 'EX', 7200);
  }

  async getUserActiveSession(userId: string): Promise<string | null> {
    return this.client.get(`active:${userId}`);
  }

  async deleteUserActiveSession(userId: string): Promise<void> {
    await this.client.del(`active:${userId}`);
  }

  // ── User Socket Mapping ───────────────────────────────────────

  async setUserSocket(userId: string, socketId: string): Promise<void> {
    await this.client.set(`sock:${userId}`, socketId, 'EX', 86400);
  }

  async getUserSocket(userId: string): Promise<string | null> {
    return this.client.get(`sock:${userId}`);
  }

  async deleteUserSocket(userId: string): Promise<void> {
    await this.client.del(`sock:${userId}`);
  }

}
