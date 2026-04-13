import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@skillwin/db';
import { PrismaService } from '../prisma/prisma.service';
import { AdminUsersService } from './admin-users.service';

// Valid transfer status transitions
const VALID_TRANSITIONS: Record<string, string[]> = {
  pending: ['documents_sent'],
  documents_sent: ['accepted'],
  accepted: ['registry_initiated'],
  registry_initiated: ['completed'],
};

@Injectable()
export class AdminTransferService {
  private readonly logger = new Logger(AdminTransferService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly adminUsersService: AdminUsersService,
  ) {}

  // ── List Transfers (Paginated + Filterable) ───────────────────

  async listTransfers(filters: {
    status?: string;
    page: number;
    limit: number;
  }) {
    const { status, page, limit } = filters;
    const skip = (page - 1) * limit;

    const where: Prisma.PropertyTransferWhereInput = {};

    if (status) {
      where.status = status;
    }

    const [transfers, total] = await Promise.all([
      this.prisma.propertyTransfer.findMany({
        where,
        include: {
          property: {
            select: {
              id: true,
              title: true,
              propertyType: true,
              city: true,
              state: true,
              prizeWorth: true,
            },
          },
          winner: {
            select: {
              id: true,
              username: true,
              displayName: true,
              email: true,
              phone: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.propertyTransfer.count({ where }),
    ]);

    return {
      data: transfers.map((t) => ({
        ...t,
        property: t.property
          ? {
              ...t.property,
              prizeWorth: Number(t.property.prizeWorth),
            }
          : null,
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ── Transfer Detail ───────────────────────────────────────────

  async getTransfer(id: string) {
    const transfer = await this.prisma.propertyTransfer.findUnique({
      where: { id },
      include: {
        property: {
          select: {
            id: true,
            title: true,
            propertyType: true,
            addressLine1: true,
            addressLine2: true,
            city: true,
            state: true,
            pincode: true,
            internalPrice: true,
            prizeWorth: true,
            ownerName: true,
            ownerPhone: true,
            ownerEmail: true,
            ownerId: true,
            status: true,
            escrowStatus: true,
            tournamentId: true,
          },
        },
        winner: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
            phone: true,
            state: true,
            kycStatus: true,
          },
        },
      },
    });

    if (!transfer) {
      throw new NotFoundException('Property transfer not found');
    }

    // Fetch tournament info if available
    let tournament = null;
    if (transfer.tournamentId) {
      tournament = await this.prisma.tournament.findUnique({
        where: { id: transfer.tournamentId },
        select: {
          id: true,
          name: true,
          status: true,
          maxParticipants: true,
          currentParticipants: true,
          entryFee: true,
          startDate: true,
          endDate: true,
        },
      });

      if (tournament) {
        tournament = {
          ...tournament,
          entryFee: Number(tournament.entryFee),
        };
      }
    }

    return {
      ...transfer,
      property: transfer.property
        ? {
            ...transfer.property,
            internalPrice: Number(transfer.property.internalPrice),
            prizeWorth: Number(transfer.property.prizeWorth),
          }
        : null,
      tournament,
    };
  }

  // ── Update Transfer Status ────────────────────────────────────

  async updateStatus(id: string, newStatus: string, adminId: string) {
    const transfer = await this.prisma.propertyTransfer.findUnique({
      where: { id },
      select: { id: true, status: true, propertyId: true, winnerId: true },
    });

    if (!transfer) {
      throw new NotFoundException('Property transfer not found');
    }

    // Validate the status transition
    const allowedNextStatuses = VALID_TRANSITIONS[transfer.status];

    if (!allowedNextStatuses || !allowedNextStatuses.includes(newStatus)) {
      throw new BadRequestException(
        `Invalid status transition: '${transfer.status}' -> '${newStatus}'. ` +
          `Allowed transitions from '${transfer.status}': ${allowedNextStatuses ? allowedNextStatuses.join(', ') : 'none'}.`,
      );
    }

    const updateData: Prisma.PropertyTransferUpdateInput = {
      status: newStatus,
    };

    // Set completedAt when marking as completed
    if (newStatus === 'completed') {
      updateData.completedAt = new Date();
    }

    const updated = await this.prisma.propertyTransfer.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        status: true,
        completedAt: true,
        updatedAt: true,
      },
    });

    await this.adminUsersService.createAuditLog(
      adminId,
      'transfer_status_updated',
      'PropertyTransfer',
      id,
      {
        propertyId: transfer.propertyId,
        winnerId: transfer.winnerId,
        previousStatus: transfer.status,
        newStatus,
      },
    );

    this.logger.log(
      `Admin ${adminId} updated transfer ${id} status: ${transfer.status} -> ${newStatus}`,
    );

    return updated;
  }

  // ── Dispute Transfer ──────────────────────────────────────────

  async disputeTransfer(id: string, reason: string, adminId: string) {
    const transfer = await this.prisma.propertyTransfer.findUnique({
      where: { id },
      select: { id: true, status: true, propertyId: true, winnerId: true },
    });

    if (!transfer) {
      throw new NotFoundException('Property transfer not found');
    }

    if (transfer.status === 'disputed') {
      throw new BadRequestException('Transfer is already disputed');
    }

    if (transfer.status === 'completed') {
      throw new BadRequestException('Cannot dispute a completed transfer');
    }

    if (!reason || reason.trim().length === 0) {
      throw new BadRequestException('Dispute reason is required');
    }

    const previousStatus = transfer.status;

    const updated = await this.prisma.propertyTransfer.update({
      where: { id },
      data: {
        status: 'disputed',
        transferDocs: {
          disputeReason: reason,
          disputedAt: new Date().toISOString(),
          previousStatus,
          disputedBy: adminId,
        },
      },
      select: {
        id: true,
        status: true,
        transferDocs: true,
        updatedAt: true,
      },
    });

    await this.adminUsersService.createAuditLog(
      adminId,
      'transfer_disputed',
      'PropertyTransfer',
      id,
      {
        propertyId: transfer.propertyId,
        winnerId: transfer.winnerId,
        previousStatus,
        reason,
      },
    );

    this.logger.log(
      `Admin ${adminId} disputed transfer ${id}: reason="${reason}"`,
    );

    return updated;
  }
}
