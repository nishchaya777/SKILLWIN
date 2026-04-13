import { Injectable, BadRequestException, NotFoundException, ConflictException, Logger } from '@nestjs/common';
import { createHash, createCipheriv, randomBytes } from 'crypto';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { S3Service } from '../s3/s3.service';

const REQUIRED_DOCS = ['aadhaar', 'pan', 'voter_id'];

@Injectable()
export class KycService {
  private readonly logger = new Logger(KycService.name);

  constructor(
    private prisma: PrismaService,
    private s3Service: S3Service,
    private configService: ConfigService,
  ) {}

  async getStatus(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { kycStatus: true },
    });
    const documents = await this.prisma.kycDocument.findMany({
      where: { userId },
      select: {
        id: true,
        documentType: true,
        verificationStatus: true,
        nameOnDocument: true,
        createdAt: true,
        verifiedAt: true,
        rejectionReason: true,
      },
    });

    return {
      overallStatus: user?.kycStatus || 'pending',
      documents,
      requiredDocuments: REQUIRED_DOCS,
      submittedTypes: documents.map((d) => d.documentType),
      missingTypes: REQUIRED_DOCS.filter((t) => !documents.find((d) => d.documentType === t)),
    };
  }

  async uploadDocument(
    userId: string,
    documentType: string,
    documentNumber: string,
    nameOnDocument: string | undefined,
    fileBuffer: Buffer,
    mimetype: string,
    fileName: string,
  ) {
    // 1. Validate document type
    if (!REQUIRED_DOCS.includes(documentType)) {
      throw new BadRequestException(`Invalid document type. Must be one of: ${REQUIRED_DOCS.join(', ')}`);
    }

    // 2. Check if user already has this doc type
    const existing = await this.prisma.kycDocument.findUnique({
      where: { userId_documentType: { userId, documentType } },
    });
    if (existing) {
      throw new ConflictException(`${documentType} document already submitted`);
    }

    // 3. Hash document number for dedup
    const documentHash = createHash('sha256')
      .update(documentNumber.trim().toLowerCase())
      .digest('hex');

    // 4. Check for duplicate document (multi-account detection)
    const duplicate = await this.prisma.kycDocument.findFirst({
      where: { documentHash, userId: { not: userId } },
    });
    if (duplicate) {
      this.logger.warn(`Duplicate document detected: ${documentType} hash=${documentHash} user=${userId}`);
      throw new ConflictException({ message: 'This document is already registered with another account', code: 'KYC_DUPLICATE_DOCUMENT' });
    }

    // 5. Encrypt document number (AES-256)
    const documentNumberEnc = this.encryptDocumentNumber(documentNumber);

    // 6. Upload file to S3
    const ext = fileName.split('.').pop() || 'pdf';
    const key = `kyc/${userId}/${documentType}/${Date.now()}.${ext}`;
    await this.s3Service.uploadFile(key, fileBuffer, mimetype);

    // 7. Create KYC document record
    const doc = await this.prisma.kycDocument.create({
      data: {
        userId,
        documentType,
        documentNumberEnc,
        documentHash,
        documentUrl: key,
        nameOnDocument: nameOnDocument || null,
      },
    });

    // 8. Check if all required docs are now submitted
    const allDocs = await this.prisma.kycDocument.findMany({
      where: { userId },
      select: { documentType: true },
    });
    const submittedTypes = allDocs.map((d) => d.documentType);
    const allSubmitted = REQUIRED_DOCS.every((t) => submittedTypes.includes(t));

    if (allSubmitted) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { kycStatus: 'submitted' },
      });
    }

    return {
      id: doc.id,
      documentType: doc.documentType,
      verificationStatus: doc.verificationStatus,
      createdAt: doc.createdAt,
    };
  }

  async listDocuments(userId: string) {
    return this.prisma.kycDocument.findMany({
      where: { userId },
      select: {
        id: true,
        documentType: true,
        verificationStatus: true,
        nameOnDocument: true,
        createdAt: true,
        verifiedAt: true,
        rejectionReason: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async deleteDocument(userId: string, documentId: string) {
    const doc = await this.prisma.kycDocument.findFirst({
      where: { id: documentId, userId },
    });

    if (!doc) throw new NotFoundException('Document not found');
    if (doc.verificationStatus !== 'pending') {
      throw new BadRequestException('Can only delete documents with pending status');
    }

    // Delete from S3
    await this.s3Service.deleteFile(doc.documentUrl);

    // Delete from DB
    await this.prisma.kycDocument.delete({ where: { id: documentId } });

    // Reset KYC status if it was 'submitted'
    await this.prisma.user.update({
      where: { id: userId },
      data: { kycStatus: 'pending' },
    });

    return { deleted: true };
  }

  private encryptDocumentNumber(text: string): string {
    const key = this.configService.get<string>('KYC_ENCRYPTION_KEY', '0'.repeat(64));
    const keyBuffer = Buffer.from(key, 'hex');
    const iv = randomBytes(16);
    const cipher = createCipheriv('aes-256-cbc', keyBuffer, iv);
    let encrypted = cipher.update(text, 'utf-8', 'hex');
    encrypted += cipher.final('hex');
    return iv.toString('hex') + ':' + encrypted;
  }
}
