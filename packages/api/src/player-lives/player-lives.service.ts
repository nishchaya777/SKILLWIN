import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const MAX_LIVES = 3;
const STREAK_FOR_EXTRA = 3;
const MAX_EXTRA_LIVES = 2;

@Injectable()
export class PlayerLivesService {
  private readonly logger = new Logger(PlayerLivesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getLives(userId: string) {
    let lives = await this.prisma.playerLives.findUnique({
      where: { userId },
    });

    if (!lives) {
      lives = await this.prisma.playerLives.create({
        data: {
          userId,
          livesRemaining: MAX_LIVES,
          maxLives: MAX_LIVES,
          weekStartDate: this.getCurrentWeekStart(),
          livesLostThisWeek: 0,
          extraLivesEarned: 0,
          currentWinStreak: 0,
          streakForExtraLife: STREAK_FOR_EXTRA,
        },
      });
    }

    // Check if week has reset
    const currentWeekStart = this.getCurrentWeekStart();
    if (lives.weekStartDate < currentWeekStart) {
      lives = await this.resetWeeklyLives(userId);
    }

    return lives;
  }

  async canPlay(userId: string): Promise<boolean> {
    const lives = await this.getLives(userId);
    return lives.livesRemaining > 0;
  }

  async consumeLife(userId: string) {
    const lives = await this.getLives(userId);

    if (lives.livesRemaining <= 0) {
      throw new BadRequestException('No lives remaining. Wait for weekly reset or earn more via win streaks.');
    }

    return this.prisma.playerLives.update({
      where: { userId },
      data: {
        livesRemaining: { decrement: 1 },
        livesLostThisWeek: { increment: 1 },
        currentWinStreak: 0,
        lastLifeLostAt: new Date(),
      },
    });
  }

  async recordWin(userId: string) {
    const lives = await this.getLives(userId);
    const newStreak = lives.currentWinStreak + 1;

    const data: any = {
      currentWinStreak: newStreak,
    };

    // Check if streak earns an extra life
    if (newStreak > 0 && newStreak % STREAK_FOR_EXTRA === 0) {
      if (lives.extraLivesEarned < MAX_EXTRA_LIVES) {
        data.livesRemaining = { increment: 1 };
        data.extraLivesEarned = { increment: 1 };
        this.logger.log(`User ${userId} earned an extra life! Streak: ${newStreak}`);
      }
    }

    return this.prisma.playerLives.update({
      where: { userId },
      data,
    });
  }

  async recordDraw(userId: string) {
    // Draw doesn't affect lives or streak
    return this.getLives(userId);
  }

  async purchaseExtraLife(userId: string) {
    const lives = await this.getLives(userId);

    if (lives.livesPurchasedThisWeek >= 1) {
      throw new BadRequestException('Already purchased an extra life this week. Limit: 1 per week.');
    }

    // Deduct Rs.49 from wallet
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) throw new BadRequestException('Wallet not found');

    const price = 49;
    if (Number(wallet.balance) < price) {
      throw new BadRequestException('Insufficient balance. Need Rs.49 for extra life.');
    }

    const currentWeekStart = this.getCurrentWeekStart();

    // Atomic transaction: deduct wallet + create purchase + update lives
    const [updatedLives] = await this.prisma.$transaction([
      this.prisma.playerLives.update({
        where: { userId },
        data: {
          livesRemaining: { increment: 1 },
          livesPurchasedThisWeek: { increment: 1 },
        },
      }),
      this.prisma.wallet.update({
        where: { userId },
        data: { balance: { decrement: price } },
      }),
      this.prisma.transaction.create({
        data: {
          walletId: wallet.id,
          userId,
          type: 'life_purchase',
          amount: -price,
          balanceBefore: Number(wallet.balance),
          balanceAfter: Number(wallet.balance) - price,
          status: 'completed',
          metadata: { item: 'extra_life', weekOf: currentWeekStart.toISOString() },
        },
      }),
      this.prisma.lifePurchase.create({
        data: {
          userId,
          amount: price,
          weekOf: currentWeekStart,
        },
      }),
    ]);

    this.logger.log(`User ${userId} purchased extra life for Rs.${price}`);
    return updatedLives;
  }

  async getLifeStatus(userId: string) {
    const lives = await this.getLives(userId);
    const currentWeekStart = this.getCurrentWeekStart();

    // Calculate next reset (next Sunday midnight IST)
    const nextReset = new Date(currentWeekStart);
    nextReset.setDate(nextReset.getDate() + 7);

    return {
      livesRemaining: lives.livesRemaining,
      maxLives: lives.maxLives,
      livesLostThisWeek: lives.livesLostThisWeek,
      extraLivesEarned: lives.extraLivesEarned,
      livesPurchasedThisWeek: lives.livesPurchasedThisWeek,
      currentWinStreak: lives.currentWinStreak,
      canPurchase: lives.livesPurchasedThisWeek < 1,
      purchasePrice: 49,
      nextResetDate: nextReset.toISOString(),
      weekStartDate: currentWeekStart.toISOString(),
    };
  }

  private async resetWeeklyLives(userId: string) {
    this.logger.log(`Resetting weekly lives for user ${userId}`);
    return this.prisma.playerLives.update({
      where: { userId },
      data: {
        livesRemaining: MAX_LIVES,
        livesLostThisWeek: 0,
        livesPurchasedThisWeek: 0,
        extraLivesEarned: 0,
        currentWinStreak: 0,
        weekStartDate: this.getCurrentWeekStart(),
        lastResetAt: new Date(),
      },
    });
  }

  private getCurrentWeekStart(): Date {
    const now = new Date();
    const day = now.getDay(); // 0 = Sunday
    const diff = now.getDate() - day;
    const weekStart = new Date(now.getFullYear(), now.getMonth(), diff);
    weekStart.setHours(0, 0, 0, 0);
    return weekStart;
  }
}
