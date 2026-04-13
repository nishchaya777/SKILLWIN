import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { PrismaService } from '../prisma/prisma.service';
import { AdminUsersService } from './admin-users.service';
import { PricingService } from '../pricing/pricing.service';

@Injectable()
export class AdminWinnerService {
  private readonly logger = new Logger(AdminWinnerService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly adminUsersService: AdminUsersService,
    private readonly pricingService: PricingService,
  ) {}

  // ── Event Listener ───────────────────────────────────────────
  @OnEvent('tournament.completed')
  async handleTournamentCompleted(payload: {
    tournamentId: string;
    winnerId: string | null;
    propertyId: string | null;
  }) {
    if (!payload.propertyId) return; // No property linked, skip
    try {
      await this.assignWinner(payload.tournamentId);
    } catch (error: any) {
      this.logger.error(
        `Auto-assign winner failed for tournament ${payload.tournamentId}: ${error.message}`,
      );
    }
  }

  // ── Auto-Assign Winner ────────────────────────────────────────
  //
  // Called after a tournament completes. Determines the winner from
  // TournamentEntry (rank=1 / highest score), awards the property,
  // creates the PropertyTransfer, OwnerPayout, and notification.

  async assignWinner(tournamentId: string) {
    // 1. Get tournament with property info
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
      select: {
        id: true,
        name: true,
        status: true,
        entryFee: true,
        totalFeesCollected: true,
        property: {
          select: {
            id: true,
            title: true,
            ownerId: true,
            internalPrice: true,
            prizeWorth: true,
            status: true,
            awardedTo: true,
          },
        },
      },
    });

    if (!tournament) {
      throw new NotFoundException('Tournament not found');
    }

    if (tournament.status !== 'completed') {
      throw new BadRequestException(
        `Tournament must be completed before assigning a winner. Current status: '${tournament.status}'.`,
      );
    }

    const property = tournament.property;
    if (!property) {
      throw new BadRequestException(
        'Tournament has no linked property. Cannot assign a property winner.',
      );
    }

    if (property.awardedTo) {
      throw new BadRequestException(
        'Property has already been awarded to a winner',
      );
    }

    // 2. Get the winner — rank=1 or highest score
    const winnerEntry = await this.prisma.tournamentEntry.findFirst({
      where: { tournamentId },
      orderBy: [{ rank: 'asc' }, { score: 'desc' }],
      select: {
        id: true,
        userId: true,
        rank: true,
        score: true,
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
          },
        },
      },
    });

    if (!winnerEntry) {
      throw new BadRequestException(
        'No entries found for this tournament. Cannot assign a winner.',
      );
    }

    const winnerId = winnerEntry.userId;

    // 3. Perform all winner-assignment operations atomically
    const result = await this.prisma.$transaction(async (tx) => {
      // 3a. Update Property: award to winner
      await tx.property.update({
        where: { id: property.id },
        data: {
          awardedTo: winnerId,
          awardedAt: new Date(),
          status: 'awarded',
        },
      });

      // 3b. Create PropertyTransfer (status=pending)
      const transfer = await tx.propertyTransfer.create({
        data: {
          propertyId: property.id,
          tournamentId,
          winnerId,
          status: 'pending',
        },
      });

      // 3c. Create OwnerPayout if property has an owner
      let payout = null;
      if (property.ownerId) {
        const internalPrice = Number(property.internalPrice);
        const entryFee = Number(tournament.entryFee);

        // Calculate revenue split
        const split = this.pricingService.calculateRevenueSplit(
          Number(tournament.totalFeesCollected),
          internalPrice,
        );

        // Calculate TDS on the property winnings
        const { tdsAmount } = this.pricingService.calculateTdsOnWinnings(
          Number(property.prizeWorth),
          entryFee,
        );

        const netAmount = Math.round((internalPrice - tdsAmount) * 100) / 100;

        payout = await tx.ownerPayout.create({
          data: {
            ownerId: property.ownerId,
            propertyId: property.id,
            tournamentId,
            amount: internalPrice,
            gstAmount: split.gstAmount,
            tdsAmount,
            netAmount: Math.max(netAmount, 0),
            status: 'pending',
          },
        });
      }

      // 3d. Create notification for the winner
      await tx.notification.create({
        data: {
          userId: winnerId,
          type: 'property_won',
          title: 'Congratulations! You won a property!',
          body: `You have won "${property.title}" in the tournament "${tournament.name}". Our team will contact you for the transfer process.`,
          data: {
            propertyId: property.id,
            tournamentId,
            transferId: transfer.id,
          },
          channel: 'in_app',
        },
      });

      return { transfer, payout };
    });

    this.logger.log(
      `Winner assigned for tournament ${tournamentId}: userId=${winnerId}, ` +
        `propertyId=${property.id}, transferId=${result.transfer.id}`,
    );

    return {
      winner: {
        userId: winnerEntry.userId,
        username: winnerEntry.user.username,
        displayName: winnerEntry.user.displayName,
        rank: winnerEntry.rank,
        score: winnerEntry.score,
      },
      transfer: result.transfer,
      payout: result.payout
        ? {
            ...result.payout,
            amount: Number(result.payout.amount),
            gstAmount: Number(result.payout.gstAmount),
            tdsAmount: Number(result.payout.tdsAmount),
            netAmount: Number(result.payout.netAmount),
          }
        : null,
    };
  }

  // ── Manual Winner Assignment ──────────────────────────────────
  //
  // Admin override to manually assign a specific user as the winner
  // of a tournament. Used for dispute resolution or edge cases.

  async manualAssignWinner(
    tournamentId: string,
    winnerId: string,
    adminId: string,
  ) {
    // Validate the tournament
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
      select: {
        id: true,
        name: true,
        status: true,
        entryFee: true,
        totalFeesCollected: true,
        property: {
          select: {
            id: true,
            title: true,
            ownerId: true,
            internalPrice: true,
            prizeWorth: true,
            status: true,
            awardedTo: true,
          },
        },
      },
    });

    if (!tournament) {
      throw new NotFoundException('Tournament not found');
    }

    const property = tournament.property;
    if (!property) {
      throw new BadRequestException(
        'Tournament has no linked property. Cannot assign a property winner.',
      );
    }

    if (property.awardedTo) {
      throw new BadRequestException(
        'Property has already been awarded to a winner',
      );
    }

    // Validate the winner is a participant in the tournament
    const entry = await this.prisma.tournamentEntry.findUnique({
      where: {
        tournamentId_userId: { tournamentId, userId: winnerId },
      },
      select: { id: true, userId: true, rank: true, score: true },
    });

    if (!entry) {
      throw new BadRequestException(
        'The specified user is not a participant in this tournament',
      );
    }

    // Validate the winner user exists
    const winner = await this.prisma.user.findUnique({
      where: { id: winnerId },
      select: { id: true, username: true, displayName: true },
    });

    if (!winner) {
      throw new NotFoundException('Winner user not found');
    }

    // Perform all winner-assignment operations atomically
    const result = await this.prisma.$transaction(async (tx) => {
      // Award property to winner
      await tx.property.update({
        where: { id: property.id },
        data: {
          awardedTo: winnerId,
          awardedAt: new Date(),
          status: 'awarded',
        },
      });

      // Create PropertyTransfer
      const transfer = await tx.propertyTransfer.create({
        data: {
          propertyId: property.id,
          tournamentId,
          winnerId,
          status: 'pending',
        },
      });

      // Create OwnerPayout if property has an owner
      let payout = null;
      if (property.ownerId) {
        const internalPrice = Number(property.internalPrice);
        const entryFee = Number(tournament.entryFee);

        const split = this.pricingService.calculateRevenueSplit(
          Number(tournament.totalFeesCollected),
          internalPrice,
        );

        const { tdsAmount } = this.pricingService.calculateTdsOnWinnings(
          Number(property.prizeWorth),
          entryFee,
        );

        const netAmount = Math.round((internalPrice - tdsAmount) * 100) / 100;

        payout = await tx.ownerPayout.create({
          data: {
            ownerId: property.ownerId,
            propertyId: property.id,
            tournamentId,
            amount: internalPrice,
            gstAmount: split.gstAmount,
            tdsAmount,
            netAmount: Math.max(netAmount, 0),
            status: 'pending',
          },
        });
      }

      // Create notification for the winner
      await tx.notification.create({
        data: {
          userId: winnerId,
          type: 'property_won',
          title: 'Congratulations! You won a property!',
          body: `You have been awarded "${property.title}" from tournament "${tournament.name}". Our team will contact you for the transfer process.`,
          data: {
            propertyId: property.id,
            tournamentId,
            transferId: transfer.id,
            manualAssignment: true,
          },
          channel: 'in_app',
        },
      });

      return { transfer, payout };
    });

    // Audit log for manual assignment
    await this.adminUsersService.createAuditLog(
      adminId,
      'winner_manually_assigned',
      'Tournament',
      tournamentId,
      {
        winnerId,
        winnerUsername: winner.username,
        propertyId: property.id,
        propertyTitle: property.title,
        transferId: result.transfer.id,
        entryRank: entry.rank,
        entryScore: entry.score,
      },
    );

    this.logger.log(
      `Admin ${adminId} manually assigned winner for tournament ${tournamentId}: ` +
        `userId=${winnerId} (${winner.username}), propertyId=${property.id}`,
    );

    return {
      winner: {
        userId: winner.id,
        username: winner.username,
        displayName: winner.displayName,
        entryRank: entry.rank,
        entryScore: entry.score,
      },
      transfer: result.transfer,
      payout: result.payout
        ? {
            ...result.payout,
            amount: Number(result.payout.amount),
            gstAmount: Number(result.payout.gstAmount),
            tdsAmount: Number(result.payout.tdsAmount),
            netAmount: Number(result.payout.netAmount),
          }
        : null,
    };
  }
}
