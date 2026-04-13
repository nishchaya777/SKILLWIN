import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@skillwin/db';
import { PrismaService } from '../prisma/prisma.service';
import { AdminUsersService } from './admin-users.service';
import { PricingService } from '../pricing/pricing.service';

@Injectable()
export class AdminPropertyService {
  private readonly logger = new Logger(AdminPropertyService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly adminUsersService: AdminUsersService,
    private readonly pricingService: PricingService,
  ) {}

  // ── List Properties (Paginated + Filterable) ──────────────────

  async listProperties(filters: {
    status?: string;
    city?: string;
    ownerId?: string;
    page: number;
    limit: number;
  }) {
    const { status, city, ownerId, page, limit } = filters;
    const skip = (page - 1) * limit;

    const where: Prisma.PropertyWhereInput = {};

    if (status) {
      where.status = status;
    }
    if (city) {
      where.city = { contains: city, mode: 'insensitive' };
    }
    if (ownerId) {
      where.ownerId = ownerId;
    }

    const [properties, total] = await Promise.all([
      this.prisma.property.findMany({
        where,
        select: {
          id: true,
          title: true,
          propertyType: true,
          city: true,
          state: true,
          status: true,
          escrowStatus: true,
          internalPrice: true,
          prizeWorth: true,
          ownerName: true,
          ownerId: true,
          verifiedAt: true,
          awardedTo: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.property.count({ where }),
    ]);

    return {
      data: properties.map((p) => ({
        ...p,
        internalPrice: Number(p.internalPrice),
        prizeWorth: Number(p.prizeWorth),
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ── Property Detail ───────────────────────────────────────────

  async getPropertyDetail(id: string) {
    const property = await this.prisma.property.findUnique({
      where: { id },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            kycStatus: true,
            isActive: true,
          },
        },
        documents: {
          select: {
            id: true,
            documentType: true,
            documentUrl: true,
            fileName: true,
            fileSizeBytes: true,
            verificationStatus: true,
            verifiedBy: true,
            verifiedAt: true,
            notes: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        escrowAgreements: {
          select: {
            id: true,
            status: true,
            signedAt: true,
            securityDepositAmount: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        tournament: {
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
    });

    if (!property) {
      throw new NotFoundException('Property not found');
    }

    return {
      ...property,
      internalPrice: Number(property.internalPrice),
      prizeWorth: Number(property.prizeWorth),
      serviceFeePct: Number(property.serviceFeePct),
      serviceFeeAmount: Number(property.serviceFeeAmount),
      areaSqft: Number(property.areaSqft),
      areaGaj: property.areaGaj ? Number(property.areaGaj) : null,
      latitude: property.latitude ? Number(property.latitude) : null,
      longitude: property.longitude ? Number(property.longitude) : null,
      escrowAgreements: property.escrowAgreements.map((e) => ({
        ...e,
        securityDepositAmount: e.securityDepositAmount
          ? Number(e.securityDepositAmount)
          : null,
      })),
      tournament: property.tournament
        ? {
            ...property.tournament,
            entryFee: Number(property.tournament.entryFee),
          }
        : null,
    };
  }

  // ── Verify Property ───────────────────────────────────────────

  async verifyProperty(id: string, adminId: string) {
    const property = await this.prisma.property.findUnique({
      where: { id },
      select: { id: true, title: true, status: true },
    });

    if (!property) {
      throw new NotFoundException('Property not found');
    }

    if (property.status !== 'submitted') {
      throw new BadRequestException(
        `Cannot verify property with status '${property.status}'. Must be 'submitted'.`,
      );
    }

    const updated = await this.prisma.property.update({
      where: { id },
      data: {
        status: 'verified',
        verifiedBy: adminId,
        verifiedAt: new Date(),
      },
      select: {
        id: true,
        title: true,
        status: true,
        verifiedBy: true,
        verifiedAt: true,
      },
    });

    await this.adminUsersService.createAuditLog(
      adminId,
      'property_verified',
      'Property',
      id,
      {
        title: property.title,
        previousStatus: property.status,
        newStatus: 'verified',
      },
    );

    this.logger.log(
      `Admin ${adminId} verified property ${id} (${property.title})`,
    );

    return updated;
  }

  // ── Reject Property ───────────────────────────────────────────

  async rejectProperty(id: string, reason: string, adminId: string) {
    const property = await this.prisma.property.findUnique({
      where: { id },
      select: { id: true, title: true, status: true },
    });

    if (!property) {
      throw new NotFoundException('Property not found');
    }

    if (property.status !== 'submitted') {
      throw new BadRequestException(
        `Cannot reject property with status '${property.status}'. Must be 'submitted'.`,
      );
    }

    if (!reason || reason.trim().length === 0) {
      throw new BadRequestException('Rejection reason is required');
    }

    const updated = await this.prisma.property.update({
      where: { id },
      data: {
        status: 'rejected',
        rejectionReason: reason,
        verifiedBy: adminId,
        verifiedAt: new Date(),
      },
      select: {
        id: true,
        title: true,
        status: true,
        rejectionReason: true,
        verifiedAt: true,
      },
    });

    await this.adminUsersService.createAuditLog(
      adminId,
      'property_rejected',
      'Property',
      id,
      {
        title: property.title,
        previousStatus: property.status,
        newStatus: 'rejected',
        reason,
      },
    );

    this.logger.log(
      `Admin ${adminId} rejected property ${id} (${property.title}): ${reason}`,
    );

    return updated;
  }

  // ── Property Documents ────────────────────────────────────────

  async getPropertyDocuments(id: string) {
    const property = await this.prisma.property.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!property) {
      throw new NotFoundException('Property not found');
    }

    const documents = await this.prisma.propertyDocument.findMany({
      where: { propertyId: id },
      select: {
        id: true,
        documentType: true,
        documentUrl: true,
        fileName: true,
        fileSizeBytes: true,
        verificationStatus: true,
        verifiedBy: true,
        verifiedAt: true,
        notes: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return { data: documents };
  }

  // ── Verify Document ───────────────────────────────────────────

  async verifyDocument(docId: string, adminId: string) {
    const document = await this.prisma.propertyDocument.findUnique({
      where: { id: docId },
      select: {
        id: true,
        propertyId: true,
        documentType: true,
        verificationStatus: true,
      },
    });

    if (!document) {
      throw new NotFoundException('Property document not found');
    }

    if (document.verificationStatus !== 'pending') {
      throw new BadRequestException(
        `Document is already ${document.verificationStatus}`,
      );
    }

    const updated = await this.prisma.propertyDocument.update({
      where: { id: docId },
      data: {
        verificationStatus: 'verified',
        verifiedBy: adminId,
        verifiedAt: new Date(),
      },
      select: {
        id: true,
        documentType: true,
        verificationStatus: true,
        verifiedAt: true,
      },
    });

    await this.adminUsersService.createAuditLog(
      adminId,
      'property_document_verified',
      'PropertyDocument',
      docId,
      {
        propertyId: document.propertyId,
        documentType: document.documentType,
      },
    );

    this.logger.log(
      `Admin ${adminId} verified document ${docId} (${document.documentType}) for property ${document.propertyId}`,
    );

    return updated;
  }

  // ── Reject Document ───────────────────────────────────────────

  async rejectDocument(docId: string, reason: string, adminId: string) {
    const document = await this.prisma.propertyDocument.findUnique({
      where: { id: docId },
      select: {
        id: true,
        propertyId: true,
        documentType: true,
        verificationStatus: true,
      },
    });

    if (!document) {
      throw new NotFoundException('Property document not found');
    }

    if (document.verificationStatus !== 'pending') {
      throw new BadRequestException(
        `Document is already ${document.verificationStatus}`,
      );
    }

    if (!reason || reason.trim().length === 0) {
      throw new BadRequestException('Rejection reason is required');
    }

    const updated = await this.prisma.propertyDocument.update({
      where: { id: docId },
      data: {
        verificationStatus: 'rejected',
        verifiedBy: adminId,
        verifiedAt: new Date(),
        notes: reason,
      },
      select: {
        id: true,
        documentType: true,
        verificationStatus: true,
        notes: true,
        verifiedAt: true,
      },
    });

    await this.adminUsersService.createAuditLog(
      adminId,
      'property_document_rejected',
      'PropertyDocument',
      docId,
      {
        propertyId: document.propertyId,
        documentType: document.documentType,
        reason,
      },
    );

    this.logger.log(
      `Admin ${adminId} rejected document ${docId} (${document.documentType}) for property ${document.propertyId}: ${reason}`,
    );

    return updated;
  }

  // ── Create Tournament from Property ───────────────────────────

  async createTournamentFromProperty(
    propertyId: string,
    dto: {
      name: string;
      maxParticipants: number;
      registrationStart: string;
      registrationEnd: string;
      startDate: string;
      endDate: string;
    },
    adminId: string,
  ) {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      select: {
        id: true,
        title: true,
        status: true,
        escrowStatus: true,
        internalPrice: true,
        prizeWorth: true,
        serviceFeePct: true,
        propertyType: true,
        tournamentId: true,
      },
    });

    if (!property) {
      throw new NotFoundException('Property not found');
    }

    if (property.status !== 'verified') {
      throw new BadRequestException(
        `Property must be verified before creating a tournament. Current status: '${property.status}'.`,
      );
    }

    if (property.escrowStatus !== 'active') {
      throw new BadRequestException(
        `Property must have an active escrow before creating a tournament. Current escrow status: '${property.escrowStatus}'.`,
      );
    }

    if (property.tournamentId) {
      throw new BadRequestException(
        'Property already has a tournament linked to it',
      );
    }

    // Calculate entry fee via PricingService
    const pricing = this.pricingService.calculateEntryFee(
      Number(property.internalPrice),
      dto.maxParticipants,
      Number(property.serviceFeePct),
    );

    // Create the tournament and link it to the property atomically
    const result = await this.prisma.$transaction(async (tx) => {
      const tournament = await tx.tournament.create({
        data: {
          name: dto.name,
          gameType: 'chess', // default game type
          entryFee: pricing.entryFee,
          maxParticipants: dto.maxParticipants,
          prizeWorth: Number(property.prizeWorth),
          prizeDescription: property.title,
          registrationStart: new Date(dto.registrationStart),
          registrationEnd: new Date(dto.registrationEnd),
          startDate: new Date(dto.startDate),
          endDate: new Date(dto.endDate),
          status: 'draft',
          createdBy: adminId,
        },
      });

      await tx.property.update({
        where: { id: propertyId },
        data: { tournamentId: tournament.id },
      });

      return tournament;
    });

    await this.adminUsersService.createAuditLog(
      adminId,
      'tournament_created_from_property',
      'Tournament',
      result.id,
      {
        propertyId,
        propertyTitle: property.title,
        tournamentName: dto.name,
        entryFee: pricing.entryFee,
        maxParticipants: dto.maxParticipants,
        pricing,
      },
    );

    this.logger.log(
      `Admin ${adminId} created tournament ${result.id} from property ${propertyId} (entry fee: ${pricing.entryFee})`,
    );

    return {
      tournament: {
        ...result,
        entryFee: Number(result.entryFee),
        prizeWorth: result.prizeWorth ? Number(result.prizeWorth) : null,
        totalFeesCollected: Number(result.totalFeesCollected),
      },
      pricing,
    };
  }

  // ── Find Duplicate Properties ─────────────────────────────────

  async findDuplicateProperties() {
    // Find properties that share the same addressHash (non-null)
    const duplicates = await this.prisma.$queryRaw<
      { address_hash: string; count: bigint; ids: string[] }[]
    >`
      SELECT address_hash, COUNT(*) as count, ARRAY_AGG(id) as ids
      FROM properties
      WHERE address_hash IS NOT NULL
      GROUP BY address_hash
      HAVING COUNT(*) > 1
      ORDER BY count DESC
    `;

    // Fetch full property details for duplicates
    const results = await Promise.all(
      duplicates.map(async (dup) => {
        const properties = await this.prisma.property.findMany({
          where: { id: { in: dup.ids } },
          select: {
            id: true,
            title: true,
            addressLine1: true,
            city: true,
            state: true,
            pincode: true,
            status: true,
            ownerName: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'asc' },
        });

        return {
          addressHash: dup.address_hash,
          count: Number(dup.count),
          properties,
        };
      }),
    );

    return { data: results };
  }
}
