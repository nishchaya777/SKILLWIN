import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterOwnerDto } from './dto/register-owner.dto';
import { LoginOwnerDto } from './dto/login-owner.dto';
import { UpdateOwnerProfileDto } from './dto/update-owner-profile.dto';

const BCRYPT_ROUNDS = 12;

@Injectable()
export class PropertyOwnerService {
  private readonly logger = new Logger(PropertyOwnerService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async register(dto: RegisterOwnerDto) {
    // Check unique email
    const existingEmail = await this.prisma.propertyOwner.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (existingEmail) {
      throw new ConflictException({ message: 'Email already registered', code: 'OWNER_EMAIL_EXISTS' });
    }

    // Check unique phone
    const existingPhone = await this.prisma.propertyOwner.findUnique({
      where: { phone: dto.phone },
    });
    if (existingPhone) {
      throw new ConflictException({ message: 'Phone number already registered', code: 'OWNER_PHONE_EXISTS' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    // Create owner
    const owner = await this.prisma.propertyOwner.create({
      data: {
        email: dto.email.toLowerCase(),
        phone: dto.phone,
        passwordHash,
        name: dto.name,
        businessName: dto.businessName || null,
      },
    });

    // Generate tokens
    const tokens = await this.generateTokenPair(owner.id, owner.email);

    this.logger.log(`Property owner registered: ${owner.email}`);

    return {
      ...tokens,
      owner: {
        id: owner.id,
        email: owner.email,
        phone: owner.phone,
        name: owner.name,
        businessName: owner.businessName,
        kycStatus: owner.kycStatus,
        isActive: owner.isActive,
      },
    };
  }

  async login(dto: LoginOwnerDto) {
    // Find by email
    const owner = await this.prisma.propertyOwner.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (!owner) {
      throw new UnauthorizedException({ message: 'Invalid credentials', code: 'OWNER_INVALID_CREDENTIALS' });
    }

    // Verify password
    const passwordValid = await bcrypt.compare(dto.password, owner.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException({ message: 'Invalid credentials', code: 'OWNER_INVALID_CREDENTIALS' });
    }

    // Check active status
    if (!owner.isActive) {
      throw new UnauthorizedException({ message: 'Account is deactivated', code: 'OWNER_DEACTIVATED' });
    }

    // Generate tokens
    const tokens = await this.generateTokenPair(owner.id, owner.email);

    this.logger.log(`Property owner logged in: ${owner.email}`);

    return {
      ...tokens,
      owner: {
        id: owner.id,
        email: owner.email,
        phone: owner.phone,
        name: owner.name,
        businessName: owner.businessName,
        kycStatus: owner.kycStatus,
        isActive: owner.isActive,
      },
    };
  }

  async getProfile(ownerId: string) {
    const owner = await this.prisma.propertyOwner.findUniqueOrThrow({
      where: { id: ownerId },
      select: {
        id: true,
        email: true,
        phone: true,
        name: true,
        businessName: true,
        kycStatus: true,
        bankDetails: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return owner;
  }

  async updateProfile(ownerId: string, dto: UpdateOwnerProfileDto) {
    const data: Record<string, any> = {};

    if (dto.name !== undefined) data.name = dto.name;
    if (dto.businessName !== undefined) data.businessName = dto.businessName;
    if (dto.bankDetails !== undefined) data.bankDetails = dto.bankDetails;

    if (Object.keys(data).length === 0) {
      throw new BadRequestException({ message: 'No fields to update', code: 'OWNER_NO_UPDATE' });
    }

    const owner = await this.prisma.propertyOwner.update({
      where: { id: ownerId },
      data,
      select: {
        id: true,
        email: true,
        phone: true,
        name: true,
        businessName: true,
        kycStatus: true,
        bankDetails: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return owner;
  }

  async uploadKyc(ownerId: string, dto: { documentType: string; documentUrl: string }) {
    const doc = await this.prisma.ownerKycDocument.upsert({
      where: {
        ownerId_documentType: {
          ownerId,
          documentType: dto.documentType,
        },
      },
      create: {
        ownerId,
        documentType: dto.documentType,
        documentUrl: dto.documentUrl,
        verificationStatus: 'pending',
      },
      update: {
        documentUrl: dto.documentUrl,
        verificationStatus: 'pending',
        verifiedBy: null,
        verifiedAt: null,
        rejectionReason: null,
      },
    });

    // Update owner KYC status to pending if not already
    await this.prisma.propertyOwner.update({
      where: { id: ownerId },
      data: { kycStatus: 'pending' },
    });

    this.logger.log(`Owner KYC document uploaded: ${doc.id} (${dto.documentType})`);

    return doc;
  }

  async getKycStatus(ownerId: string) {
    const documents = await this.prisma.ownerKycDocument.findMany({
      where: { ownerId },
      select: {
        id: true,
        documentType: true,
        documentUrl: true,
        verificationStatus: true,
        verifiedAt: true,
        rejectionReason: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const owner = await this.prisma.propertyOwner.findUniqueOrThrow({
      where: { id: ownerId },
      select: { kycStatus: true },
    });

    return {
      overallStatus: owner.kycStatus,
      documents,
    };
  }

  async generateTokenPair(ownerId: string, email: string) {
    const config = this.configService;
    const privateKey = config.get<string>('jwt.privateKey');

    const signOptions = privateKey
      ? { algorithm: 'RS256' as const, privateKey }
      : { secret: config.get<string>('jwt.secret') };

    // Access token (15min) with type: 'owner_access'
    const accessToken = this.jwtService.sign(
      { sub: ownerId, email, type: 'owner_access' },
      { ...signOptions, expiresIn: '15m' },
    );

    // Refresh token (30d) with type: 'owner_refresh'
    const refreshToken = this.jwtService.sign(
      { sub: ownerId, email, type: 'owner_refresh' },
      { ...signOptions, expiresIn: '30d' },
    );

    return { accessToken, refreshToken };
  }
}
