import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@skillwin/db';
import { PrismaService } from '../prisma/prisma.service';
import { EscrowStatus } from '@skillwin/shared';
import { CreateEscrowDto } from './dto/create-escrow.dto';
import { ListEscrowDto } from './dto/list-escrow.dto';

@Injectable()
export class EscrowService {
  private readonly logger = new Logger(EscrowService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ── Create Escrow Agreement ───────────────────────────────────
  //
  // Creates a new escrow agreement linking a property to its owner.
  // Both the EscrowAgreement and Property.escrowStatus are updated
  // atomically inside a transaction.

  async createEscrowAgreement(dto: CreateEscrowDto) {
    const property = await this.prisma.property.findUnique({
      where: { id: dto.propertyId },
      select: { id: true, title: true, escrowStatus: true, ownerId: true },
    });

    if (!property) {
      throw new NotFoundException(`Property not found: ${dto.propertyId}`);
    }

    if (property.escrowStatus && property.escrowStatus !== EscrowStatus.RELEASED) {
      throw new BadRequestException(
        `Property already has an active escrow (status: ${property.escrowStatus})`,
      );
    }

    const owner = await this.prisma.propertyOwner.findUnique({
      where: { id: dto.ownerId },
      select: { id: true, name: true },
    });

    if (!owner) {
      throw new NotFoundException(`Property owner not found: ${dto.ownerId}`);
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const agreement = await tx.escrowAgreement.create({
        data: {
          propertyId: dto.propertyId,
          ownerId: dto.ownerId,
          status: EscrowStatus.PENDING,
          securityDepositAmount: dto.securityDepositAmount ?? null,
          releaseConditions: {},
        },
      });

      await tx.property.update({
        where: { id: dto.propertyId },
        data: { escrowStatus: EscrowStatus.PENDING },
      });

      return agreement;
    });

    this.logger.log(
      `Escrow agreement created: id=${result.id}, property=${dto.propertyId}, owner=${dto.ownerId}`,
    );

    return this.serializeAgreement(result);
  }

  // ── Sign Agreement ────────────────────────────────────────────
  //
  // Called when the property owner signs the escrow agreement.
  // Validates that the caller is the agreement owner.

  async signAgreement(agreementId: string, ownerId: string) {
    const agreement = await this.prisma.escrowAgreement.findUnique({
      where: { id: agreementId },
    });

    if (!agreement) {
      throw new NotFoundException(`Escrow agreement not found: ${agreementId}`);
    }

    if (agreement.ownerId !== ownerId) {
      throw new ForbiddenException('Only the property owner can sign this agreement');
    }

    if (agreement.status !== EscrowStatus.PENDING) {
      throw new BadRequestException(
        `Cannot sign agreement with status: ${agreement.status}. Must be 'pending'.`,
      );
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.escrowAgreement.update({
        where: { id: agreementId },
        data: {
          status: EscrowStatus.SIGNED,
          signedAt: new Date(),
        },
      });

      await tx.property.update({
        where: { id: agreement.propertyId },
        data: { escrowStatus: EscrowStatus.SIGNED },
      });

      return updated;
    });

    this.logger.log(
      `Escrow agreement signed: id=${agreementId}, owner=${ownerId}`,
    );

    return this.serializeAgreement(result);
  }

  // ── Activate Escrow (Admin) ───────────────────────────────────
  //
  // Admin activates the escrow after verifying the owner has signed
  // and all conditions are met. The property can now be listed in
  // tournaments.

  async activateEscrow(agreementId: string, adminId: string) {
    const agreement = await this.prisma.escrowAgreement.findUnique({
      where: { id: agreementId },
    });

    if (!agreement) {
      throw new NotFoundException(`Escrow agreement not found: ${agreementId}`);
    }

    if (agreement.status !== EscrowStatus.SIGNED) {
      throw new BadRequestException(
        `Cannot activate agreement with status: ${agreement.status}. Must be 'signed'.`,
      );
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.escrowAgreement.update({
        where: { id: agreementId },
        data: { status: EscrowStatus.ACTIVE },
      });

      await tx.property.update({
        where: { id: agreement.propertyId },
        data: { escrowStatus: EscrowStatus.ACTIVE },
      });

      return updated;
    });

    this.logger.log(
      `Escrow activated: id=${agreementId}, admin=${adminId}`,
    );

    return this.serializeAgreement(result);
  }

  // ── Release Escrow (Admin) ────────────────────────────────────
  //
  // Admin releases the escrow after the tournament completes and the
  // property has been transferred to the winner. Owner payout can
  // proceed after release.

  async releaseEscrow(agreementId: string, adminId: string) {
    const agreement = await this.prisma.escrowAgreement.findUnique({
      where: { id: agreementId },
    });

    if (!agreement) {
      throw new NotFoundException(`Escrow agreement not found: ${agreementId}`);
    }

    if (agreement.status !== EscrowStatus.ACTIVE) {
      throw new BadRequestException(
        `Cannot release agreement with status: ${agreement.status}. Must be 'active'.`,
      );
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.escrowAgreement.update({
        where: { id: agreementId },
        data: { status: EscrowStatus.RELEASED },
      });

      await tx.property.update({
        where: { id: agreement.propertyId },
        data: { escrowStatus: EscrowStatus.RELEASED },
      });

      return updated;
    });

    this.logger.log(
      `Escrow released: id=${agreementId}, admin=${adminId}`,
    );

    return this.serializeAgreement(result);
  }

  // ── Dispute Escrow ────────────────────────────────────────────
  //
  // Flags the escrow as disputed. This can happen if the owner
  // breaches conditions, documents are invalid, or either party
  // raises a complaint.

  async disputeEscrow(agreementId: string, reason: string) {
    const agreement = await this.prisma.escrowAgreement.findUnique({
      where: { id: agreementId },
    });

    if (!agreement) {
      throw new NotFoundException(`Escrow agreement not found: ${agreementId}`);
    }

    if (agreement.status === EscrowStatus.RELEASED) {
      throw new BadRequestException('Cannot dispute a released escrow agreement');
    }

    if (agreement.status === EscrowStatus.DISPUTED) {
      throw new BadRequestException('Agreement is already disputed');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      // Preserve existing release conditions and add the dispute reason
      const existingConditions =
        (agreement.releaseConditions as Record<string, unknown>) ?? {};

      const updated = await tx.escrowAgreement.update({
        where: { id: agreementId },
        data: {
          status: EscrowStatus.DISPUTED,
          releaseConditions: {
            ...existingConditions,
            disputeReason: reason,
            disputedAt: new Date().toISOString(),
          },
        },
      });

      await tx.property.update({
        where: { id: agreement.propertyId },
        data: { escrowStatus: EscrowStatus.DISPUTED },
      });

      return updated;
    });

    this.logger.log(
      `Escrow disputed: id=${agreementId}, reason="${reason}"`,
    );

    return this.serializeAgreement(result);
  }

  // ── Read Operations ───────────────────────────────────────────

  async getAgreement(agreementId: string) {
    const agreement = await this.prisma.escrowAgreement.findUnique({
      where: { id: agreementId },
      include: {
        property: {
          select: {
            id: true,
            title: true,
            propertyType: true,
            city: true,
            state: true,
            internalPrice: true,
            prizeWorth: true,
            status: true,
            escrowStatus: true,
          },
        },
        owner: {
          select: {
            id: true,
            name: true,
            phone: true,
            email: true,
          },
        },
      },
    });

    if (!agreement) {
      throw new NotFoundException(`Escrow agreement not found: ${agreementId}`);
    }

    return this.serializeAgreementWithRelations(agreement);
  }

  async listAgreements(filters: ListEscrowDto) {
    const { page = 1, limit = 20, status, propertyId, ownerId } = filters;
    const skip = (page - 1) * limit;

    const where: Prisma.EscrowAgreementWhereInput = {};

    if (status) {
      where.status = status;
    }
    if (propertyId) {
      where.propertyId = propertyId;
    }
    if (ownerId) {
      where.ownerId = ownerId;
    }

    const [agreements, total] = await Promise.all([
      this.prisma.escrowAgreement.findMany({
        where,
        include: {
          property: {
            select: {
              id: true,
              title: true,
              propertyType: true,
              city: true,
              state: true,
              internalPrice: true,
              prizeWorth: true,
              status: true,
              escrowStatus: true,
            },
          },
          owner: {
            select: {
              id: true,
              name: true,
              phone: true,
              email: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.escrowAgreement.count({ where }),
    ]);

    return {
      data: agreements.map((a) => this.serializeAgreementWithRelations(a)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getAgreementByPropertyId(propertyId: string) {
    const agreement = await this.prisma.escrowAgreement.findFirst({
      where: { propertyId },
      orderBy: { createdAt: 'desc' },
      include: {
        property: {
          select: {
            id: true,
            title: true,
            propertyType: true,
            city: true,
            state: true,
            internalPrice: true,
            prizeWorth: true,
            status: true,
            escrowStatus: true,
          },
        },
        owner: {
          select: {
            id: true,
            name: true,
            phone: true,
            email: true,
          },
        },
      },
    });

    if (!agreement) {
      throw new NotFoundException(`No escrow agreement for property: ${propertyId}`);
    }

    return this.serializeAgreementWithRelations(agreement);
  }

  // ── Serialization Helpers ─────────────────────────────────────
  //
  // Convert Prisma Decimal fields to plain numbers for the API response.

  private serializeAgreement(agreement: any) {
    return {
      ...agreement,
      securityDepositAmount: agreement.securityDepositAmount
        ? Number(agreement.securityDepositAmount)
        : null,
    };
  }

  private serializeAgreementWithRelations(agreement: any) {
    return {
      ...agreement,
      securityDepositAmount: agreement.securityDepositAmount
        ? Number(agreement.securityDepositAmount)
        : null,
      property: agreement.property
        ? {
            ...agreement.property,
            internalPrice: Number(agreement.property.internalPrice),
            prizeWorth: Number(agreement.property.prizeWorth),
          }
        : null,
    };
  }
}
