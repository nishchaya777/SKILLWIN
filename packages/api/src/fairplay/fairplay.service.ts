import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CheatDetectionService } from './cheat-detection.service';
import { CHEAT_SCORE_FLAG_THRESHOLD } from '@skillwin/shared';

@Injectable()
export class FairplayService {
  private readonly logger = new Logger(FairplayService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cheatDetection: CheatDetectionService,
  ) {}

  async analyzeAndFlag(sessionId: string, player1Id: string, player2Id: string): Promise<void> {
    try {
      const result = await this.cheatDetection.analyzeSession(sessionId);

      if (result.cheatScore >= CHEAT_SCORE_FLAG_THRESHOLD) {
        // Determine which player(s) to flag based on moves
        const moves = await this.prisma.gameMove.findMany({
          where: { sessionId },
          orderBy: { moveNumber: 'asc' },
        });

        // Group flags by player
        for (const flag of result.flags) {
          // Create fraud flag for both players if unclear, or analyze per-player moves
          const affectedPlayers = await this.determineAffectedPlayers(
            moves,
            flag.type,
            player1Id,
            player2Id,
          );

          for (const userId of affectedPlayers) {
            await this.prisma.fraudFlag.create({
              data: {
                userId,
                sessionId,
                flagType: flag.type,
                severity: flag.severity,
                confidence: flag.confidence,
                details: flag.details as any,
                status: 'open',
              },
            });
          }
        }

        // Update session cheat score
        await this.prisma.gameSession.update({
          where: { id: sessionId },
          data: {
            cheatScore: result.cheatScore,
            flagged: true,
          },
        });

        this.logger.warn(
          `Session ${sessionId} flagged with cheat score ${result.cheatScore} (${result.flags.length} flags)`,
        );
      }
    } catch (error: any) {
      this.logger.error(`Failed to analyze session ${sessionId}: ${error.message}`);
    }
  }

  async getFlagsByUser(userId: string, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;

    const [flags, total] = await Promise.all([
      this.prisma.fraudFlag.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.fraudFlag.count({ where: { userId } }),
    ]);

    return {
      data: flags,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getAllFlags(status?: string, severity?: string, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (status) where.status = status;
    if (severity) where.severity = severity;

    const [flags, total] = await Promise.all([
      this.prisma.fraudFlag.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          user: { select: { id: true, username: true, email: true } },
        },
      }),
      this.prisma.fraudFlag.count({ where }),
    ]);

    return {
      data: flags,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async reviewFlag(
    flagId: string,
    adminId: string,
    resolution: string,
    actionTaken: string,
  ) {
    return this.prisma.fraudFlag.update({
      where: { id: flagId },
      data: {
        status: 'reviewed',
        reviewedBy: adminId,
        reviewedAt: new Date(),
        resolution,
        actionTaken,
      },
    });
  }

  private async determineAffectedPlayers(
    moves: any[],
    flagType: string,
    player1Id: string,
    player2Id: string,
  ): Promise<string[]> {
    // For tab switching and focus loss, check per-player moves
    if (flagType === 'tab_switching' || flagType === 'focus_loss') {
      const p1Moves = moves.filter((m) => m.userId === player1Id);
      const p2Moves = moves.filter((m) => m.userId === player2Id);

      const affected: string[] = [];
      const p1Suspicious = p1Moves.some((m) => m.tabSwitches > 0 || m.focusLost);
      const p2Suspicious = p2Moves.some((m) => m.tabSwitches > 0 || m.focusLost);

      if (p1Suspicious) affected.push(player1Id);
      if (p2Suspicious) affected.push(player2Id);

      return affected.length > 0 ? affected : [player1Id, player2Id];
    }

    // For timing-based flags, flag both (needs manual review)
    return [player1Id, player2Id];
  }
}
