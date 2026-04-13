import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../prisma/prisma.service';
import { GamesService } from '../games/games.service';
import { NotificationsService } from '../notifications/notifications.service';
import { BracketService } from './bracket.service';
import {
  TournamentStatus,
  TournamentEntryStatus,
  GameType,
  DEFAULT_CHESS_TIME_CONTROL,
} from '@skillwin/shared';

@Injectable()
export class TournamentsService {
  private readonly logger = new Logger(TournamentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gamesService: GamesService,
    private readonly notificationsService: NotificationsService,
    private readonly bracketService: BracketService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async listTournaments(status?: string, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (status) where.status = status;

    const [tournaments, total] = await Promise.all([
      this.prisma.tournament.findMany({
        where,
        orderBy: { startDate: 'asc' },
        skip,
        take: limit,
        include: { _count: { select: { entries: true } } },
      }),
      this.prisma.tournament.count({ where }),
    ]);

    return {
      data: tournaments,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getTournamentById(id: string) {
    const tournament = await this.prisma.tournament.findUnique({
      where: { id },
      include: {
        entries: {
          include: { user: { select: { id: true, username: true, skillRating: true } } },
          orderBy: { score: 'desc' },
        },
        _count: { select: { entries: true, sessions: true } },
      },
    });

    if (!tournament) throw new NotFoundException('Tournament not found');
    return tournament;
  }

  async joinTournament(tournamentId: string, userId: string) {
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) throw new NotFoundException('Tournament not found');
    if (tournament.status !== TournamentStatus.REGISTRATION) {
      throw new BadRequestException('Tournament is not accepting registrations');
    }
    if (tournament.currentParticipants >= tournament.maxParticipants) {
      throw new BadRequestException('Tournament is full');
    }

    // Check if already registered
    const existing = await this.prisma.tournamentEntry.findFirst({
      where: { tournamentId, userId },
    });
    if (existing) throw new BadRequestException('Already registered for this tournament');

    // Deduct entry fee from wallet
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) throw new BadRequestException('Wallet not found');

    const entryFee = Number(tournament.entryFee);
    if (Number(wallet.balance) < entryFee) {
      throw new BadRequestException('Insufficient balance for entry fee');
    }

    // Transaction: deduct fee + create entry + increment participant count
    const [entry] = await this.prisma.$transaction([
      this.prisma.tournamentEntry.create({
        data: {
          tournamentId,
          userId,
          status: TournamentEntryStatus.REGISTERED,
        },
      }),
      this.prisma.wallet.update({
        where: { userId },
        data: { balance: { decrement: entryFee } },
      }),
      this.prisma.tournament.update({
        where: { id: tournamentId },
        data: {
          currentParticipants: { increment: 1 },
          totalFeesCollected: { increment: entryFee },
        },
      }),
      this.prisma.transaction.create({
        data: {
          walletId: wallet.id,
          userId,
          type: 'tournament_entry',
          amount: -entryFee,
          balanceBefore: Number(wallet.balance),
          balanceAfter: Number(wallet.balance) - entryFee,
          tournamentId,
          status: 'completed',
        },
      }),
    ]);

    return entry;
  }

  async leaveTournament(tournamentId: string, userId: string) {
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) throw new NotFoundException('Tournament not found');
    if (tournament.status !== TournamentStatus.REGISTRATION) {
      throw new BadRequestException('Cannot leave tournament after registration closes');
    }

    const entry = await this.prisma.tournamentEntry.findFirst({
      where: { tournamentId, userId },
    });
    if (!entry) throw new BadRequestException('Not registered for this tournament');

    const entryFee = Number(tournament.entryFee);
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) throw new BadRequestException('Wallet not found');

    // Refund entry fee
    await this.prisma.$transaction([
      this.prisma.tournamentEntry.delete({ where: { id: entry.id } }),
      this.prisma.wallet.update({
        where: { userId },
        data: { balance: { increment: entryFee } },
      }),
      this.prisma.tournament.update({
        where: { id: tournamentId },
        data: {
          currentParticipants: { decrement: 1 },
          totalFeesCollected: { decrement: entryFee },
        },
      }),
      this.prisma.transaction.create({
        data: {
          walletId: wallet.id,
          userId,
          type: 'tournament_refund',
          amount: entryFee,
          balanceBefore: Number(wallet.balance),
          balanceAfter: Number(wallet.balance) + entryFee,
          tournamentId,
          status: 'completed',
        },
      }),
    ]);

    return { message: 'Left tournament, entry fee refunded' };
  }

  async startTournament(tournamentId: string) {
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        entries: {
          include: { user: { select: { id: true, skillRating: true } } },
        },
      },
    });

    if (!tournament) throw new NotFoundException('Tournament not found');
    if (tournament.status !== TournamentStatus.REGISTRATION) {
      throw new BadRequestException('Tournament cannot be started in current status');
    }
    if (tournament.entries.length < tournament.minParticipants) {
      throw new BadRequestException(
        `Need at least ${tournament.minParticipants} participants to start`,
      );
    }

    // Generate bracket
    const seedEntries = tournament.entries.map((e) => ({
      userId: e.userId,
      rating: e.user.skillRating,
    }));

    const rounds = this.bracketService.generateSingleEliminationBracket(seedEntries);

    // Update tournament status and store bracket
    await this.prisma.tournament.update({
      where: { id: tournamentId },
      data: {
        status: TournamentStatus.ACTIVE,
        roundStructure: rounds as any,
      },
    });

    // Mark all entries as active
    await this.prisma.tournamentEntry.updateMany({
      where: { tournamentId },
      data: { status: TournamentEntryStatus.ACTIVE },
    });

    // Create game sessions for round 1 (non-bye matches)
    const round1 = rounds[0];
    for (const match of round1.matches) {
      if (match.isBye || !match.player2Id) continue;

      await this.gamesService.createSession(
        match.player1Id,
        match.player2Id,
        tournament.gameType as GameType,
        DEFAULT_CHESS_TIME_CONTROL,
        tournamentId,
        1,
      );
    }

    // Notify all participants
    for (const entry of tournament.entries) {
      await this.notificationsService.create({
        userId: entry.userId,
        type: 'tournament_started',
        title: 'Tournament Started',
        body: `${tournament.name} has begun! Check your matchup.`,
        data: { tournamentId },
      });
    }

    this.logger.log(`Tournament ${tournamentId} started with ${tournament.entries.length} players`);
    return { message: 'Tournament started', rounds };
  }

  async onGameCompleted(
    sessionId: string,
    tournamentId: string,
    winnerId: string | null,
    roundNumber: number,
  ): Promise<void> {
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
    });
    if (!tournament) return;

    const session = await this.prisma.gameSession.findUnique({
      where: { id: sessionId },
    });
    if (!session) return;

    const player1Id = session.player1Id;
    const player2Id = session.player2Id!;

    // Update entry stats
    if (winnerId) {
      const loserId = winnerId === player1Id ? player2Id : player1Id;

      await Promise.all([
        this.prisma.tournamentEntry.updateMany({
          where: { tournamentId, userId: winnerId },
          data: {
            gamesPlayed: { increment: 1 },
            gamesWon: { increment: 1 },
            score: { increment: 3 },
          },
        }),
        this.prisma.tournamentEntry.updateMany({
          where: { tournamentId, userId: loserId },
          data: {
            gamesPlayed: { increment: 1 },
            gamesLost: { increment: 1 },
            status: TournamentEntryStatus.ELIMINATED,
            eliminatedAt: new Date(),
          },
        }),
      ]);
    } else {
      // Draw
      await this.prisma.tournamentEntry.updateMany({
        where: { tournamentId, userId: { in: [player1Id, player2Id] } },
        data: {
          gamesPlayed: { increment: 1 },
          gamesDrawn: { increment: 1 },
          score: { increment: 1 },
        },
      });
    }

    // Check if current round is complete
    const roundSessions = await this.prisma.gameSession.findMany({
      where: { tournamentId, roundNumber },
    });

    const allComplete = roundSessions.every(
      (s) => s.status === 'completed' || s.status === 'abandoned',
    );

    if (allComplete) {
      await this.advanceRound(tournamentId, roundNumber);
    }
  }

  async advanceRound(tournamentId: string, completedRound: number): Promise<void> {
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
    });
    if (!tournament) return;

    const rounds = tournament.roundStructure as unknown as any[];
    const totalRounds = rounds.length;
    const nextRound = completedRound + 1;

    if (nextRound > totalRounds) {
      // Tournament is over
      await this.completeTournament(tournamentId);
      return;
    }

    // Get winners from completed round sessions
    const completedSessions = await this.prisma.gameSession.findMany({
      where: { tournamentId, roundNumber: completedRound },
    });

    const winners = completedSessions
      .filter((s) => s.winnerId)
      .map((s) => s.winnerId!);

    // Also include bye winners from the round structure
    const completedRoundStructure = rounds[completedRound - 1];
    if (completedRoundStructure?.matches) {
      for (const match of completedRoundStructure.matches) {
        if (match.isBye && match.player1Id) {
          winners.push(match.player1Id);
        }
      }
    }

    // Update bracket with new round pairings
    const updatedRounds = this.bracketService.advanceSingleElimination(
      rounds,
      completedRound,
      winners,
    );

    await this.prisma.tournament.update({
      where: { id: tournamentId },
      data: { roundStructure: updatedRounds as any },
    });

    // Create sessions for next round
    const nextRoundMatches = updatedRounds[nextRound - 1]?.matches || [];
    for (const match of nextRoundMatches) {
      if (match.isBye || !match.player1Id || !match.player2Id) continue;

      await this.gamesService.createSession(
        match.player1Id,
        match.player2Id,
        tournament.gameType as GameType,
        DEFAULT_CHESS_TIME_CONTROL,
        tournamentId,
        nextRound,
      );
    }

    this.logger.log(`Tournament ${tournamentId}: Round ${nextRound} started`);
  }

  async completeTournament(tournamentId: string): Promise<void> {
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        entries: { orderBy: { score: 'desc' }, take: 1 },
      },
    });
    if (!tournament) return;

    const winnerId = tournament.entries[0]?.userId;

    await this.prisma.tournament.update({
      where: { id: tournamentId },
      data: { status: TournamentStatus.COMPLETED },
    });

    // Notify winner
    if (winnerId) {
      await this.notificationsService.create({
        userId: winnerId,
        type: 'tournament_won',
        title: 'Tournament Won!',
        body: `Congratulations! You won "${tournament.name}"!`,
        data: { tournamentId, prizeWorth: tournament.prizeWorth?.toString() },
      });
    }

    // Emit event for cross-module handling (winner assignment, etc.)
    this.eventEmitter.emit('tournament.completed', {
      tournamentId,
      winnerId,
      propertyId: tournament.propertyId,
    });

    this.logger.log(`Tournament ${tournamentId} completed. Winner: ${winnerId}`);
  }

  async getMyEntries(userId: string) {
    return this.prisma.tournamentEntry.findMany({
      where: { userId },
      orderBy: { joinedAt: 'desc' },
      include: {
        tournament: {
          select: {
            id: true,
            name: true,
            status: true,
            gameType: true,
            startDate: true,
            prizeWorth: true,
          },
        },
      },
    });
  }
}
