import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TransparencyService {
  constructor(private readonly prisma: PrismaService) {}

  async getPublicPropertyDetail(propertyId: string) {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      select: {
        id: true,
        title: true,
        propertyType: true,
        city: true,
        state: true,
        status: true,
        prizeWorth: true,
        createdAt: true,
        awardedTo: true,
        awardedAt: true,
        documents: {
          where: { verificationStatus: 'verified' },
          select: {
            id: true,
            documentType: true,
            verificationStatus: true,
            verifiedAt: true,
          },
        },
        escrowAgreements: {
          where: { status: { in: ['active', 'released'] } },
          select: { status: true, signedAt: true },
        },
        tournament: {
          select: {
            id: true,
            name: true,
            status: true,
            startDate: true,
            maxParticipants: true,
            currentParticipants: true,
          },
        },
      },
    });

    if (!property) {
      throw new NotFoundException('Property not found');
    }

    const publicStatuses = [
      'listed',
      'tournament_active',
      'awarded',
      'transferring',
      'transferred',
    ];

    if (!publicStatuses.includes(property.status)) {
      throw new NotFoundException('Property is not publicly available');
    }

    const verificationBadge = {
      isVerified: property.status !== 'draft',
      escrowActive: property.escrowAgreements.length > 0,
      documentsVerified: property.documents.length > 0,
    };

    return { ...property, verificationBadge };
  }

  async getRecentWinners(limit: number = 10) {
    const properties = await this.prisma.property.findMany({
      where: { awardedTo: { not: null } },
      orderBy: { awardedAt: 'desc' },
      take: limit,
      select: {
        id: true,
        title: true,
        city: true,
        propertyType: true,
        awardedAt: true,
        winner: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
          },
        },
        tournament: {
          select: {
            id: true,
            name: true,
            gameType: true,
          },
        },
      },
    });

    return properties.map((p) => ({
      property: {
        id: p.id,
        title: p.title,
        city: p.city,
        propertyType: p.propertyType,
        awardedAt: p.awardedAt,
      },
      user: p.winner,
      tournament: p.tournament || null,
    }));
  }

  async getTournamentTransparency(tournamentId: string) {
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
      select: {
        id: true,
        name: true,
        status: true,
        entryFee: true,
        maxParticipants: true,
        currentParticipants: true,
        totalFeesCollected: true,
        startDate: true,
        gameType: true,
        property: {
          select: {
            id: true,
            title: true,
            city: true,
            propertyType: true,
            prizeWorth: true,
          },
        },
      },
    });

    if (!tournament) {
      throw new NotFoundException('Tournament not found');
    }

    if (!['active', 'completed'].includes(tournament.status)) {
      throw new NotFoundException('Tournament transparency not available');
    }

    const totalCollected = Number(tournament.totalFeesCollected);
    const entryFeePerPlayer = Number(tournament.entryFee);
    const gstRate = 28;
    const afterGst = totalCollected / 1.28;
    const gstCollected = totalCollected - afterGst;
    const propertyValue = Number(tournament.property?.prizeWorth || 0);
    const platformFee = afterGst - propertyValue;

    return {
      tournament: {
        id: tournament.id,
        name: tournament.name,
        status: tournament.status,
        entryFee: tournament.entryFee,
        maxParticipants: tournament.maxParticipants,
        currentParticipants: tournament.currentParticipants,
        startDate: tournament.startDate,
        gameType: tournament.gameType,
      },
      property: tournament.property,
      financialBreakdown: {
        totalCollected: Number(totalCollected.toFixed(2)),
        entryFeePerPlayer: Number(entryFeePerPlayer.toFixed(2)),
        gstRate,
        gstCollected: Number(gstCollected.toFixed(2)),
        afterGst: Number(afterGst.toFixed(2)),
        propertyValue: Number(propertyValue.toFixed(2)),
        platformFee: Number(platformFee.toFixed(2)),
      },
    };
  }
}
