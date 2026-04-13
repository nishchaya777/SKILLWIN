import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { S3Service } from '../s3/s3.service';
import { AdminUsersService } from './admin-users.service';
import { PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class AdminKycService {
  private readonly logger = new Logger(AdminKycService.name);

  constructor(
    private prisma: PrismaService,
    private s3Service: S3Service,
    private adminUsersService: AdminUsersService,
  ) {}

  async getPendingKyc(query: PaginationDto) {
    const { page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const [documents, total] = await Promise.all([
      this.prisma.kycDocument.findMany({
        where: { verificationStatus: 'pending' },
        select: {
          id: true,
          documentType: true,
          verificationStatus: true,
          nameOnDocument: true,
          apiVerified: true,
          livenessScore: true,
          createdAt: true,
          user: {
            select: {
              id: true,
              username: true,
              email: true,
              phone: true,
              displayName: true,
              kycStatus: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
        skip,
        take: limit,
      }),
      this.prisma.kycDocument.count({
        where: { verificationStatus: 'pending' },
      }),
    ]);

    return {
      data: documents,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async approveDocument(adminId: string, documentId: string, req?: any) {
    const document = await this.prisma.kycDocument.findUnique({
      where: { id: documentId },
      include: {
        user: { select: { id: true, username: true, kycStatus: true } },
      },
    });

    if (!document) {
      throw new NotFoundException('KYC document not found');
    }

    if (document.verificationStatus !== 'pending') {
      throw new BadRequestException(
        `Document is already ${document.verificationStatus}`,
      );
    }

    // Update document status
    const updatedDoc = await this.prisma.kycDocument.update({
      where: { id: documentId },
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

    // Check if all user documents are now verified
    const allDocs = await this.prisma.kycDocument.findMany({
      where: { userId: document.userId },
      select: { verificationStatus: true },
    });

    const allVerified = allDocs.every(
      (doc) => doc.verificationStatus === 'verified',
    );

    if (allVerified && allDocs.length > 0) {
      await this.prisma.user.update({
        where: { id: document.userId },
        data: { kycStatus: 'verified' },
      });

      this.logger.log(
        `All KYC documents verified for user ${document.userId} — user KYC status set to verified`,
      );
    }

    // Create audit log
    await this.adminUsersService.createAuditLog(
      adminId,
      'kyc_approve',
      'KycDocument',
      documentId,
      {
        documentType: document.documentType,
        userId: document.userId,
        username: document.user.username,
        allDocsVerified: allVerified,
      },
      req,
    );

    this.logger.log(
      `Admin ${adminId} approved KYC document ${documentId} (${document.documentType}) for user ${document.userId}`,
    );

    return updatedDoc;
  }

  async rejectDocument(adminId: string, documentId: string, reason: string, req?: any) {
    const document = await this.prisma.kycDocument.findUnique({
      where: { id: documentId },
      include: {
        user: { select: { id: true, username: true } },
      },
    });

    if (!document) {
      throw new NotFoundException('KYC document not found');
    }

    if (document.verificationStatus !== 'pending') {
      throw new BadRequestException(
        `Document is already ${document.verificationStatus}`,
      );
    }

    // Update document status with rejection reason
    const updatedDoc = await this.prisma.kycDocument.update({
      where: { id: documentId },
      data: {
        verificationStatus: 'rejected',
        verifiedBy: adminId,
        verifiedAt: new Date(),
        rejectionReason: reason,
      },
      select: {
        id: true,
        documentType: true,
        verificationStatus: true,
        rejectionReason: true,
        verifiedAt: true,
      },
    });

    // Set user KYC status to rejected
    await this.prisma.user.update({
      where: { id: document.userId },
      data: { kycStatus: 'rejected' },
    });

    // Create audit log
    await this.adminUsersService.createAuditLog(
      adminId,
      'kyc_reject',
      'KycDocument',
      documentId,
      {
        documentType: document.documentType,
        userId: document.userId,
        username: document.user.username,
        reason,
      },
      req,
    );

    this.logger.log(
      `Admin ${adminId} rejected KYC document ${documentId} (${document.documentType}) for user ${document.userId}: ${reason}`,
    );

    return updatedDoc;
  }

  async getDocumentSignedUrl(documentId: string) {
    const document = await this.prisma.kycDocument.findUnique({
      where: { id: documentId },
      select: { id: true, documentUrl: true, documentType: true },
    });

    if (!document) {
      throw new NotFoundException('KYC document not found');
    }

    const signedUrl = await this.s3Service.getSignedUrl(document.documentUrl, 900); // 15 minutes

    return {
      documentId: document.id,
      documentType: document.documentType,
      url: signedUrl,
      expiresIn: 900,
    };
  }
}
