import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminDashboardService {
  private readonly logger = new Logger(AdminDashboardService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getOverview() {
    const [
      totalUsers, activeUsers, totalProperties, totalTournaments,
      activeTournaments, activeGames, totalTransactions,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { status: 'active' } }),
      this.prisma.property.count(),
      this.prisma.tournament.count(),
      this.prisma.tournament.count({ where: { status: 'active' } }),
      this.prisma.gameSession.count({ where: { status: 'active' } }),
      this.prisma.transaction.count({ where: { status: 'completed' } }),
    ]);

    // Calculate total revenue (sum of completed entry_fee transactions)
    const revenueResult = await this.prisma.transaction.aggregate({
      where: { type: 'tournament_entry', status: 'completed' },
      _sum: { amount: true },
    });

    return {
      totalUsers,
      activeUsers,
      totalProperties,
      totalTournaments,
      activeTournaments,
      activeGames,
      totalTransactions,
      totalRevenue: revenueResult._sum.amount ? Math.abs(Number(revenueResult._sum.amount)) : 0,
    };
  }

  async getPropertyPipeline() {
    // Count properties by status
    const statuses = ['draft', 'submitted', 'under_review', 'verified', 'escrow_pending', 'escrow_active', 'listed', 'tournament_active', 'awarded', 'transferring', 'transferred', 'rejected'];

    const counts = await Promise.all(
      statuses.map(async (status) => ({
        status,
        count: await this.prisma.property.count({ where: { status } }),
      }))
    );

    return { pipeline: counts };
  }

  async getRevenueBreakdown() {
    const [entryFees, deposits, withdrawals, lifePurchases] = await Promise.all([
      this.prisma.transaction.aggregate({
        where: { type: 'tournament_entry', status: 'completed' },
        _sum: { amount: true, gstAmount: true },
        _count: true,
      }),
      this.prisma.transaction.aggregate({
        where: { type: 'deposit', status: 'completed' },
        _sum: { amount: true },
        _count: true,
      }),
      this.prisma.transaction.aggregate({
        where: { type: 'withdrawal', status: 'completed' },
        _sum: { amount: true, tdsAmount: true },
        _count: true,
      }),
      this.prisma.transaction.aggregate({
        where: { type: 'life_purchase', status: 'completed' },
        _sum: { amount: true },
        _count: true,
      }),
    ]);

    // Owner payouts
    const ownerPayouts = await this.prisma.ownerPayout.aggregate({
      where: { status: 'completed' },
      _sum: { amount: true, gstAmount: true, tdsAmount: true, netAmount: true },
      _count: true,
    });

    return {
      entryFeesCollected: Math.abs(Number(entryFees._sum.amount || 0)),
      entryFeeGst: Number(entryFees._sum.gstAmount || 0),
      entryFeeCount: entryFees._count,
      totalDeposits: Number(deposits._sum.amount || 0),
      depositCount: deposits._count,
      totalWithdrawals: Math.abs(Number(withdrawals._sum.amount || 0)),
      withdrawalTds: Number(withdrawals._sum.tdsAmount || 0),
      withdrawalCount: withdrawals._count,
      lifePurchaseRevenue: Math.abs(Number(lifePurchases._sum.amount || 0)),
      lifePurchaseCount: lifePurchases._count,
      ownerPayoutsTotal: Number(ownerPayouts._sum.amount || 0),
      ownerPayoutsNet: Number(ownerPayouts._sum.netAmount || 0),
      ownerPayoutsCount: ownerPayouts._count,
    };
  }

  async getFraudSummary() {
    const [openFlags, bySeverity] = await Promise.all([
      this.prisma.fraudFlag.count({ where: { status: 'open' } }),
      this.prisma.fraudFlag.groupBy({
        by: ['severity'],
        where: { status: 'open' },
        _count: true,
      }),
    ]);

    return {
      openFlags,
      bySeverity: bySeverity.map(s => ({ severity: s.severity, count: s._count })),
    };
  }

  async getPendingActions() {
    const [
      propertiesAwaitingReview, escrowsPending, transfersInProgress,
      withdrawalsPending, kycPending,
    ] = await Promise.all([
      this.prisma.property.count({ where: { status: 'submitted' } }),
      this.prisma.escrowAgreement.count({ where: { status: 'pending' } }),
      this.prisma.propertyTransfer.count({ where: { status: { in: ['pending', 'documents_sent', 'accepted', 'registry_initiated'] } } }),
      this.prisma.transaction.count({ where: { type: 'withdrawal', status: 'pending' } }),
      this.prisma.kycDocument.count({ where: { verificationStatus: 'pending' } }),
    ]);

    return {
      propertiesAwaitingReview,
      escrowsPending,
      transfersInProgress,
      withdrawalsPending,
      kycPending,
      totalPending: propertiesAwaitingReview + escrowsPending + transfersInProgress + withdrawalsPending + kycPending,
    };
  }

  async getUserGrowth() {
    // Get user registrations for the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentUsers = await this.prisma.user.findMany({
      where: { createdAt: { gte: thirtyDaysAgo } },
      select: { createdAt: true },
      orderBy: { createdAt: 'asc' },
    });

    // Group by date
    const dailyMap = new Map<string, number>();
    for (const user of recentUsers) {
      const dateKey = user.createdAt.toISOString().split('T')[0];
      dailyMap.set(dateKey, (dailyMap.get(dateKey) || 0) + 1);
    }

    const daily = Array.from(dailyMap.entries()).map(([date, count]) => ({ date, count }));

    return {
      last30Days: recentUsers.length,
      daily,
    };
  }

  async getGameStats() {
    const [
      totalGames, completedGames, activeGames, abandonedGames,
    ] = await Promise.all([
      this.prisma.gameSession.count(),
      this.prisma.gameSession.count({ where: { status: 'completed' } }),
      this.prisma.gameSession.count({ where: { status: 'active' } }),
      this.prisma.gameSession.count({ where: { status: 'abandoned' } }),
    ]);

    // Average duration of completed games
    const avgDuration = await this.prisma.gameSession.aggregate({
      where: { status: 'completed', durationSeconds: { not: null } },
      _avg: { durationSeconds: true },
    });

    const completionRate = totalGames > 0
      ? Math.round((completedGames / totalGames) * 10000) / 100
      : 0;

    return {
      totalGames,
      completedGames,
      activeGames,
      abandonedGames,
      avgDurationSeconds: Math.round(avgDuration._avg.durationSeconds || 0),
      completionRate,
    };
  }
}
