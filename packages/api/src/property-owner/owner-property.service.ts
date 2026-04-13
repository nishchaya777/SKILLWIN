import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { createHash } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';

@Injectable()
export class OwnerPropertyService {
  private readonly logger = new Logger(OwnerPropertyService.name);

  constructor(private prisma: PrismaService) {}

  async createProperty(ownerId: string, dto: CreatePropertyDto) {
    // Look up owner for ownerName and ownerPhone
    const owner = await this.prisma.propertyOwner.findUniqueOrThrow({
      where: { id: ownerId },
      select: { name: true, phone: true, email: true },
    });

    // Generate addressHash
    const addressHash = this.generateAddressHash(
      dto.addressLine1,
      dto.city,
      dto.state,
      dto.pincode,
    );

    const property = await this.prisma.property.create({
      data: {
        ownerId,
        ownerName: owner.name,
        ownerPhone: owner.phone,
        ownerEmail: owner.email,
        title: dto.title,
        description: dto.description || null,
        propertyType: dto.propertyType,
        addressLine1: dto.addressLine1,
        addressLine2: dto.addressLine2 || null,
        city: dto.city,
        state: dto.state,
        pincode: dto.pincode,
        latitude: dto.latitude || null,
        longitude: dto.longitude || null,
        areaSqft: dto.areaSqft,
        areaGaj: dto.areaGaj || null,
        rooms: dto.rooms || 0,
        bathrooms: dto.bathrooms || 0,
        kitchens: dto.kitchens || 0,
        floors: dto.floors || 1,
        hasParking: dto.hasParking || false,
        hasGarden: dto.hasGarden || false,
        constructionYear: dto.constructionYear || null,
        furnishing: dto.furnishing || null,
        internalPrice: dto.internalPrice,
        prizeWorth: dto.prizeWorth,
        serviceFeePct: dto.serviceFeePct,
        serviceFeeAmount: dto.serviceFeeAmount,
        photos: dto.photos || [],
        coverPhotoUrl: dto.coverPhotoUrl || null,
        status: 'draft',
        addressHash,
      },
    });

    this.logger.log(`Property created: ${property.id} by owner ${ownerId}`);

    return property;
  }

  async listProperties(ownerId: string) {
    const properties = await this.prisma.property.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        propertyType: true,
        city: true,
        state: true,
        areaSqft: true,
        prizeWorth: true,
        status: true,
        escrowStatus: true,
        coverPhotoUrl: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return properties;
  }

  async getProperty(ownerId: string, propertyId: string) {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      include: {
        documents: {
          select: {
            id: true,
            documentType: true,
            documentUrl: true,
            fileName: true,
            verificationStatus: true,
            createdAt: true,
          },
        },
      },
    });

    if (!property) {
      throw new NotFoundException({ message: 'Property not found', code: 'PROPERTY_NOT_FOUND' });
    }

    if (property.ownerId !== ownerId) {
      throw new ForbiddenException({ message: 'Not your property', code: 'PROPERTY_NOT_OWNED' });
    }

    return property;
  }

  async updateProperty(ownerId: string, propertyId: string, dto: UpdatePropertyDto) {
    // Verify ownership and check status
    const property = await this.verifyOwnershipAndGetProperty(ownerId, propertyId);

    if (property.status !== 'draft' && property.status !== 'rejected') {
      throw new BadRequestException({
        message: 'Can only update properties in draft or rejected status',
        code: 'PROPERTY_NOT_EDITABLE',
      });
    }

    // Recalculate addressHash if address fields changed
    const data: Record<string, any> = { ...dto };
    if (dto.addressLine1 || dto.city || dto.state || dto.pincode) {
      data.addressHash = this.generateAddressHash(
        dto.addressLine1 || property.addressLine1,
        dto.city || property.city,
        dto.state || property.state,
        dto.pincode || property.pincode,
      );
    }

    // If property was rejected, set back to draft on update
    if (property.status === 'rejected') {
      data.status = 'draft';
      data.rejectionReason = null;
    }

    const updated = await this.prisma.property.update({
      where: { id: propertyId },
      data,
    });

    this.logger.log(`Property updated: ${propertyId} by owner ${ownerId}`);

    return updated;
  }

  async submitForVerification(ownerId: string, propertyId: string) {
    const property = await this.verifyOwnershipAndGetProperty(ownerId, propertyId);

    if (property.status !== 'draft') {
      throw new BadRequestException({
        message: 'Only draft properties can be submitted for verification',
        code: 'PROPERTY_NOT_DRAFT',
      });
    }

    const updated = await this.prisma.property.update({
      where: { id: propertyId },
      data: { status: 'submitted' },
    });

    this.logger.log(`Property submitted for verification: ${propertyId}`);

    return updated;
  }

  async uploadDocuments(
    ownerId: string,
    propertyId: string,
    dto: { documents: Array<{ documentType: string; documentUrl: string; fileName?: string; fileSizeBytes?: number }> },
  ) {
    await this.verifyOwnershipAndGetProperty(ownerId, propertyId);

    const created = await this.prisma.$transaction(
      dto.documents.map((doc) =>
        this.prisma.propertyDocument.create({
          data: {
            propertyId,
            documentType: doc.documentType,
            documentUrl: doc.documentUrl,
            fileName: doc.fileName || null,
            fileSizeBytes: doc.fileSizeBytes || null,
            verificationStatus: 'pending',
          },
        }),
      ),
    );

    this.logger.log(`${created.length} document(s) uploaded for property ${propertyId}`);

    return created;
  }

  async getEscrowStatus(ownerId: string, propertyId: string) {
    await this.verifyOwnershipAndGetProperty(ownerId, propertyId);

    const escrow = await this.prisma.escrowAgreement.findFirst({
      where: { propertyId, ownerId },
      orderBy: { createdAt: 'desc' },
    });

    if (!escrow) {
      return { status: 'none', message: 'No escrow agreement exists for this property' };
    }

    return escrow;
  }

  async signEscrow(ownerId: string, propertyId: string) {
    await this.verifyOwnershipAndGetProperty(ownerId, propertyId);

    const escrow = await this.prisma.escrowAgreement.findFirst({
      where: { propertyId, ownerId },
      orderBy: { createdAt: 'desc' },
    });

    if (!escrow) {
      throw new NotFoundException({
        message: 'No escrow agreement found for this property',
        code: 'ESCROW_NOT_FOUND',
      });
    }

    if (escrow.status === 'signed') {
      throw new BadRequestException({
        message: 'Escrow agreement already signed',
        code: 'ESCROW_ALREADY_SIGNED',
      });
    }

    if (escrow.status !== 'pending') {
      throw new BadRequestException({
        message: 'Escrow agreement is not in a signable state',
        code: 'ESCROW_NOT_SIGNABLE',
      });
    }

    const updated = await this.prisma.escrowAgreement.update({
      where: { id: escrow.id },
      data: {
        status: 'signed',
        signedAt: new Date(),
      },
    });

    // Also update property escrow status
    await this.prisma.property.update({
      where: { id: propertyId },
      data: { escrowStatus: 'signed' },
    });

    this.logger.log(`Escrow signed for property ${propertyId} by owner ${ownerId}`);

    return updated;
  }

  async listPayouts(ownerId: string) {
    const payouts = await this.prisma.ownerPayout.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
      include: {
        property: {
          select: {
            id: true,
            title: true,
            propertyType: true,
          },
        },
      },
    });

    return payouts;
  }

  // ── Private helpers ───────────────────────────────────────────────

  private async verifyOwnershipAndGetProperty(ownerId: string, propertyId: string) {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
    });

    if (!property) {
      throw new NotFoundException({ message: 'Property not found', code: 'PROPERTY_NOT_FOUND' });
    }

    if (property.ownerId !== ownerId) {
      throw new ForbiddenException({ message: 'Not your property', code: 'PROPERTY_NOT_OWNED' });
    }

    return property;
  }

  private generateAddressHash(
    addressLine1: string,
    city: string,
    state: string,
    pincode: string,
  ): string {
    const normalized = `${addressLine1.trim().toLowerCase()}|${city.trim().toLowerCase()}|${state.trim().toLowerCase()}|${pincode.trim()}`;
    return createHash('sha256').update(normalized).digest('hex');
  }
}
