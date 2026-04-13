import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SchedulingService {
  private readonly logger = new Logger(SchedulingService.name);

  constructor(private readonly prisma: PrismaService) {}

  @Cron('0 0 * * 0', { timeZone: 'Asia/Kolkata' })
  async resetWeeklyLives() {
    this.logger.log('Running weekly lives reset...');

    const now = new Date();
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const result = await this.prisma.playerLives.updateMany({
      data: {
        livesRemaining: 3, // Uses default maxLives
        livesLostThisWeek: 0,
        livesPurchasedThisWeek: 0,
        extraLivesEarned: 0,
        currentWinStreak: 0,
        weekStartDate: weekStart,
        lastResetAt: now,
      },
    });

    this.logger.log(`Weekly lives reset complete: ${result.count} players reset`);
  }

  @Cron('0 */6 * * *')
  async recalculateRanks() {
    this.logger.log('Running rank recalculation...');

    // Get distinct game types
    const gameTypes = await this.prisma.globalRanking.findMany({
      select: { gameType: true },
      distinct: ['gameType'],
    });

    for (const { gameType } of gameTypes) {
      // Get all rankings ordered by ELO descending
      const rankings = await this.prisma.globalRanking.findMany({
        where: { gameType },
        orderBy: { eloRating: 'desc' },
        select: { id: true },
      });

      // Update ranks in batches
      for (let i = 0; i < rankings.length; i++) {
        await this.prisma.globalRanking.update({
          where: { id: rankings[i].id },
          data: { rank: i + 1 },
        });
      }

      this.logger.log(`Ranks recalculated for ${gameType}: ${rankings.length} players`);
    }
  }

  @Cron('0 2 * * *', { timeZone: 'Asia/Kolkata' })
  async dailyBadgeEvaluation() {
    this.logger.log('Daily badge evaluation running (placeholder)...');
    // Will be wired to ProgressionService in Step 8
  }
}
