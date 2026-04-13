import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { XpAction, XP_AWARDS, LEVEL_THRESHOLDS, MAX_LEVEL } from '@skillwin/shared';

@Injectable()
export class ProgressionService {
  private readonly logger = new Logger(ProgressionService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get or create progression record for a user.
   * Auto-initializes at level 1 / 0 XP if none exists.
   */
  async getProgression(userId: string) {
    let progression = await this.prisma.playerProgression.findUnique({
      where: { userId },
    });

    if (!progression) {
      progression = await this.prisma.playerProgression.create({
        data: {
          userId,
          xp: 0,
          level: 1,
          currentTierXp: 0,
          nextTierXp: LEVEL_THRESHOLDS[1] || 100,
        },
      });
    }

    return progression;
  }

  /**
   * Award XP for an action and handle level-up logic.
   * Returns the updated progression plus xpAwarded, leveledUp, and previousLevel.
   */
  async awardXp(userId: string, action: XpAction, metadata?: Record<string, any>) {
    const xpAmount = XP_AWARDS[action];
    if (!xpAmount) return;

    const progression = await this.getProgression(userId);
    const newXp = progression.xp + xpAmount;
    const newLevel = this.calculateLevel(newXp);
    const leveledUp = newLevel > progression.level;

    const nextThreshold =
      newLevel < MAX_LEVEL
        ? LEVEL_THRESHOLDS[newLevel]
        : LEVEL_THRESHOLDS[MAX_LEVEL - 1];
    const currentThreshold = LEVEL_THRESHOLDS[newLevel - 1] || 0;

    const isGameAction =
      action === XpAction.GAME_WIN ||
      action === XpAction.GAME_DRAW ||
      action === XpAction.GAME_LOSS;

    const updated = await this.prisma.playerProgression.update({
      where: { userId },
      data: {
        xp: newXp,
        level: newLevel,
        currentTierXp: newXp - currentThreshold,
        nextTierXp: nextThreshold - currentThreshold,
        totalGamesPlayed: isGameAction ? { increment: 1 } : undefined,
      },
    });

    if (leveledUp) {
      this.logger.log(
        `User ${userId} leveled up to level ${newLevel}! (${newXp} XP)`,
      );
    }

    return {
      ...updated,
      xpAwarded: xpAmount,
      leveledUp,
      previousLevel: progression.level,
    };
  }

  /**
   * Determine level from total cumulative XP using LEVEL_THRESHOLDS.
   * Walks backwards through the threshold array to find the highest qualifying level.
   */
  private calculateLevel(totalXp: number): number {
    for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
      if (totalXp >= LEVEL_THRESHOLDS[i]) {
        return Math.min(i + 1, MAX_LEVEL);
      }
    }
    return 1;
  }

  /**
   * Evaluate all achievements for a user.
   * Checks each achievement's criteria against the user's stats,
   * awards XP and increments the badge counter for any newly-earned ones.
   * Returns an array of newly-unlocked achievement codes.
   */
  async evaluateAchievements(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        totalGames: true,
        totalWins: true,
        skillRating: true,
        propertiesAwarded: { select: { id: true } },
        tournamentEntries: {
          where: { rank: 1 },
          select: { id: true },
        },
        playerLives: {
          select: { currentWinStreak: true },
        },
      },
    });

    if (!user) return [];

    // Fetch all achievements and the user's existing badges in parallel
    const [achievements, existingBadges] = await Promise.all([
      this.prisma.achievement.findMany(),
      this.prisma.playerBadge.findMany({
        where: { userId },
        select: { achievementId: true },
      }),
    ]);

    const existingIds = new Set(existingBadges.map((b) => b.achievementId));
    const newBadges: string[] = [];

    for (const achievement of achievements) {
      if (existingIds.has(achievement.id)) continue;

      const earned = this.checkCriteria(
        achievement.code,
        achievement.criteria as Record<string, unknown>,
        user,
      );

      if (earned) {
        await this.prisma.playerBadge.create({
          data: { userId, achievementId: achievement.id },
        });

        // Award XP for the achievement unlock
        await this.awardXp(userId, XpAction.ACHIEVEMENT_UNLOCK);

        await this.prisma.playerProgression.update({
          where: { userId },
          data: { achievementsUnlocked: { increment: 1 } },
        });

        newBadges.push(achievement.code);
        this.logger.log(
          `User ${userId} unlocked achievement: ${achievement.code}`,
        );
      }
    }

    return newBadges;
  }

  /**
   * Check whether a user meets the criteria for a specific achievement.
   * Game-specific achievements (quick_win, marathon, comeback_king) and
   * social/progression achievements require external metadata and return false here.
   */
  private checkCriteria(
    code: string,
    criteria: Record<string, unknown>,
    user: {
      totalGames: number;
      totalWins: number;
      skillRating: number;
      propertiesAwarded: { id: string }[];
      tournamentEntries: { id: string }[];
      playerLives: { currentWinStreak: number } | null;
    },
  ): boolean {
    switch (code) {
      case 'first_game':
        return user.totalGames >= 1;
      case 'first_win':
        return user.totalWins >= 1;
      case 'centurion':
        return user.totalGames >= 100;
      case 'veteran':
        return user.totalGames >= 500;
      case 'streak_3':
        return (user.playerLives?.currentWinStreak || 0) >= 3;
      case 'streak_5':
        return (user.playerLives?.currentWinStreak || 0) >= 5;
      case 'streak_10':
        return (user.playerLives?.currentWinStreak || 0) >= 10;
      case 'tournament_player':
        return user.tournamentEntries?.length >= 1;
      case 'tournament_winner':
        return user.tournamentEntries?.length >= 1; // Only rank=1 entries queried
      case 'property_winner':
        return user.propertiesAwarded?.length >= 1;
      case 'silver_rank':
        return user.skillRating >= 1200;
      case 'gold_rank':
        return user.skillRating >= 1400;
      case 'platinum_rank':
        return user.skillRating >= 1600;
      case 'diamond_rank':
        return user.skillRating >= 1800;
      case 'quick_win':
        return false; // Requires game-specific metadata
      case 'marathon':
        return false; // Requires game-specific metadata
      case 'comeback_king':
        return false; // Requires game-specific metadata
      case 'social_butterfly':
        return false; // Requires referral/opponent data
      case 'level_10':
        return false; // Checked via progression level
      case 'level_25':
        return false; // Checked via progression level
      default:
        return false;
    }
  }

  /**
   * Get all badges earned by a user, including the related achievement details.
   */
  async getBadges(userId: string) {
    return this.prisma.playerBadge.findMany({
      where: { userId },
      include: { achievement: true },
      orderBy: { unlockedAt: 'desc' },
    });
  }

  /**
   * List all available achievements ordered by category and name.
   */
  async listAchievements() {
    return this.prisma.achievement.findMany({
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  }

  /**
   * Paginated XP leaderboard showing player progression with basic user info.
   */
  async getXpLeaderboard(page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;

    const [players, total] = await Promise.all([
      this.prisma.playerProgression.findMany({
        orderBy: { xp: 'desc' },
        skip,
        take: limit,
        include: {
          user: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatarUrl: true,
            },
          },
        },
      }),
      this.prisma.playerProgression.count(),
    ]);

    return {
      data: players,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
