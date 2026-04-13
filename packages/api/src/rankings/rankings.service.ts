import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  GameType,
  RankTier,
  ELO_DEFAULT_RATING,
  RANK_TIER_THRESHOLDS,
} from '@skillwin/shared';

@Injectable()
export class RankingsService {
  private readonly logger = new Logger(RankingsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getOrCreateGlobalRanking(userId: string, gameType: GameType) {
    let ranking = await this.prisma.globalRanking.findFirst({
      where: { userId, gameType },
    });

    if (!ranking) {
      ranking = await this.prisma.globalRanking.create({
        data: {
          userId,
          gameType,
          eloRating: ELO_DEFAULT_RATING,
          totalGames: 0,
          totalWins: 0,
          totalDraws: 0,
        },
      });
    }

    return ranking;
  }

  async getGlobalLeaderboard(gameType: GameType, page: number = 1, limit: number = 50) {
    const skip = (page - 1) * limit;

    const [rankings, total] = await Promise.all([
      this.prisma.globalRanking.findMany({
        where: { gameType },
        orderBy: { eloRating: 'desc' },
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
      this.prisma.globalRanking.count({ where: { gameType } }),
    ]);

    // Assign rank positions based on offset
    const data = rankings.map((r, i) => ({
      ...r,
      rank: skip + i + 1,
    }));

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getPlayerRank(userId: string, gameType: GameType) {
    const ranking = await this.getOrCreateGlobalRanking(userId, gameType);

    // Count players with higher rating
    const higherCount = await this.prisma.globalRanking.count({
      where: {
        gameType,
        eloRating: { gt: ranking.eloRating },
      },
    });

    const totalPlayers = await this.prisma.globalRanking.count({
      where: { gameType },
    });

    return {
      ...ranking,
      rank: higherCount + 1,
      totalPlayers,
      tier: this.calculateTier(ranking.eloRating),
      percentile: totalPlayers > 0
        ? Math.round(((totalPlayers - higherCount) / totalPlayers) * 100)
        : 100,
    };
  }

  async recalculateRanks(gameType: GameType): Promise<void> {
    const rankings = await this.prisma.globalRanking.findMany({
      where: { gameType },
      orderBy: { eloRating: 'desc' },
    });

    const updates = rankings.map((r, i) =>
      this.prisma.globalRanking.update({
        where: { id: r.id },
        data: {
          rank: i + 1,
          tier: this.calculateTier(r.eloRating),
        },
      }),
    );

    // Batch in chunks of 50
    for (let i = 0; i < updates.length; i += 50) {
      await Promise.all(updates.slice(i, i + 50));
    }

    this.logger.log(`Recalculated ranks for ${rankings.length} players (${gameType})`);
  }

  async getTournamentLeaderboard(tournamentId: string, page: number = 1, limit: number = 50) {
    const skip = (page - 1) * limit;

    const [entries, total] = await Promise.all([
      this.prisma.tournamentEntry.findMany({
        where: { tournamentId },
        orderBy: [{ score: 'desc' }, { gamesWon: 'desc' }],
        skip,
        take: limit,
        include: {
          user: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatarUrl: true,
              skillRating: true,
            },
          },
        },
      }),
      this.prisma.tournamentEntry.count({ where: { tournamentId } }),
    ]);

    const data = entries.map((e, i) => ({
      ...e,
      rank: skip + i + 1,
    }));

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  calculateTier(eloRating: number): string {
    if (eloRating >= RANK_TIER_THRESHOLDS.diamond) return RankTier.DIAMOND;
    if (eloRating >= RANK_TIER_THRESHOLDS.platinum) return RankTier.PLATINUM;
    if (eloRating >= RANK_TIER_THRESHOLDS.gold) return RankTier.GOLD;
    if (eloRating >= RANK_TIER_THRESHOLDS.silver) return RankTier.SILVER;
    return RankTier.BRONZE;
  }
}
