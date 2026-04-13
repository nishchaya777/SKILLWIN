import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AdminUsersService } from './admin-users.service';

@Injectable()
export class AdminOwnerService {
  private readonly logger = new Logger(AdminOwnerService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly adminUsersService: AdminUsersService,
  ) {}

  // ── List Property Owners ──────────────────────────────────────

  async listOwners(page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;

    const [owners, total] = await Promise.all([
      this.prisma.propertyOwner.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          businessName: true,
          kycStatus: true,
          isActive: true,
          createdAt: true,
          _count: {
            select: { properties: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.propertyOwner.count(),
    ]);

    return {
      data: owners.map((owner) => ({
        ...owner,
        propertyCount: owner._count.properties,
        _count: undefined,
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ── Owner Detail ──────────────────────────────────────────────

  async getOwner(id: string) {
    const owner = await this.prisma.propertyOwner.findUnique({
      where: { id },
      include: {
        properties: {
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
            awardedTo: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        kycDocuments: {
          select: {
            id: true,
            documentType: true,
            documentUrl: true,
            verificationStatus: true,
            verifiedBy: true,
            verifiedAt: true,
            rejectionReason: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        payouts: {
          select: {
            id: true,
            propertyId: true,
            amount: true,
            gstAmount: true,
            tdsAmount: true,
            netAmount: true,
            status: true,
            paidAt: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!owner) {
      throw new NotFoundException('Property owner not found');
    }

    const { passwordHash, ...ownerData } = owner;

    return {
      ...ownerData,
      properties: ownerData.properties.map((p) => ({
        ...p,
        internalPrice: Number(p.internalPrice),
        prizeWorth: Number(p.prizeWorth),
      })),
      payouts: ownerData.payouts.map((p) => ({
        ...p,
        amount: Number(p.amount),
        gstAmount: Number(p.gstAmount),
        tdsAmount: Number(p.tdsAmount),
        netAmount: Number(p.netAmount),
      })),
    };
  }

  // ── Verify Owner KYC ─────────────────────────────────────────

  async verifyOwnerKyc(id: string, adminId: string) {
    const owner = await this.prisma.propertyOwner.findUnique({
      where: { id },
      select: { id: true, name: true, kycStatus: true },
    });

    if (!owner) {
      throw new NotFoundException('Property owner not found');
    }

    if (owner.kycStatus === 'verified') {
      throw new BadRequestException('Owner KYC is already verified');
    }

    // Check that the owner has at least one KYC document to verify
    const pendingDocs = await this.prisma.ownerKycDocument.findMany({
      where: { ownerId: id, verificationStatus: 'pending' },
      select: { id: true, documentType: true },
    });

    if (pendingDocs.length === 0) {
      // Check if all docs are already verified
      const allDocs = await this.prisma.ownerKycDocument.count({
        where: { ownerId: id },
      });

      if (allDocs === 0) {
        throw new BadRequestException(
          'Owner has no KYC documents submitted. Cannot verify.',
        );
      }
    }

    // Approve all pending KYC documents and set owner KYC status atomically
    await this.prisma.$transaction(async (tx) => {
      // Verify all pending documents
      if (pendingDocs.length > 0) {
        await tx.ownerKycDocument.updateMany({
          where: { ownerId: id, verificationStatus: 'pending' },
          data: {
            verificationStatus: 'verified',
            verifiedBy: adminId,
            verifiedAt: new Date(),
          },
        });
      }

      // Update owner KYC status
      await tx.propertyOwner.update({
        where: { id },
        data: { kycStatus: 'verified' },
      });
    });

    await this.adminUsersService.createAuditLog(
      adminId,
      'owner_kyc_verified',
      'PropertyOwner',
      id,
      {
        ownerName: owner.name,
        previousKycStatus: owner.kycStatus,
        documentsVerified: pendingDocs.map((d) => ({
          id: d.id,
          type: d.documentType,
        })),
      },
    );

    this.logger.log(
      `Admin ${adminId} verified KYC for owner ${id} (${owner.name}), ` +
        `${pendingDocs.length} document(s) approved`,
    );

    return {
      ownerId: id,
      kycStatus: 'verified',
      documentsVerified: pendingDocs.length,
    };
  }

  // ── Reject Owner KYC ──────────────────────────────────────────

  async rejectOwnerKyc(id: string, reason: string, adminId: string) {
    const owner = await this.prisma.propertyOwner.findUnique({
      where: { id },
      select: { id: true, name: true, kycStatus: true },
    });

    if (!owner) {
      throw new NotFoundException('Property owner not found');
    }

    if (!reason || reason.trim().length === 0) {
      throw new BadRequestException('Rejection reason is required');
    }

    // Reject all pending KYC documents and set owner KYC status atomically
    const pendingDocs = await this.prisma.ownerKycDocument.findMany({
      where: { ownerId: id, verificationStatus: 'pending' },
      select: { id: true, documentType: true },
    });

    await this.prisma.$transaction(async (tx) => {
      // Reject all pending documents
      if (pendingDocs.length > 0) {
        await tx.ownerKycDocument.updateMany({
          where: { ownerId: id, verificationStatus: 'pending' },
          data: {
            verificationStatus: 'rejected',
            verifiedBy: adminId,
            verifiedAt: new Date(),
            rejectionReason: reason,
          },
        });
      }

      // Update owner KYC status
      await tx.propertyOwner.update({
        where: { id },
        data: { kycStatus: 'rejected' },
      });
    });

    await this.adminUsersService.createAuditLog(
      adminId,
      'owner_kyc_rejected',
      'PropertyOwner',
      id,
      {
        ownerName: owner.name,
        previousKycStatus: owner.kycStatus,
        reason,
        documentsRejected: pendingDocs.map((d) => ({
          id: d.id,
          type: d.documentType,
        })),
      },
    );

    this.logger.log(
      `Admin ${adminId} rejected KYC for owner ${id} (${owner.name}): ${reason}`,
    );

    return {
      ownerId: id,
      kycStatus: 'rejected',
      reason,
      documentsRejected: pendingDocs.length,
    };
  }

  // ── Deactivate Owner ──────────────────────────────────────────

  async deactivateOwner(id: string, adminId: string) {
    const owner = await this.prisma.propertyOwner.findUnique({
      where: { id },
      select: { id: true, name: true, isActive: true },
    });

    if (!owner) {
      throw new NotFoundException('Property owner not found');
    }

    if (!owner.isActive) {
      throw new BadRequestException('Owner is already deactivated');
    }

    const updated = await this.prisma.propertyOwner.update({
      where: { id },
      data: { isActive: false },
      select: {
        id: true,
        name: true,
        isActive: true,
        updatedAt: true,
      },
    });

    await this.adminUsersService.createAuditLog(
      adminId,
      'owner_deactivated',
      'PropertyOwner',
      id,
      {
        ownerName: owner.name,
      },
    );

    this.logger.log(
      `Admin ${adminId} deactivated owner ${id} (${owner.name})`,
    );

    return updated;
  }
}
