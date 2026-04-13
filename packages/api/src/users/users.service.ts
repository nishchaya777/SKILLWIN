import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { S3Service } from '../s3/s3.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private s3Service: S3Service,
  ) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  }

  async findByPhone(phone: string) {
    return this.prisma.user.findUnique({ where: { phone } });
  }

  async findByEmailOrPhone(identifier: string) {
    // Try email first, then phone
    const byEmail = await this.prisma.user.findUnique({ where: { email: identifier.toLowerCase() } });
    if (byEmail) return byEmail;
    return this.prisma.user.findUnique({ where: { phone: identifier } });
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        wallet: { select: { balance: true, lockedBalance: true } },
      },
    });
    if (!user) throw new NotFoundException('User not found');

    const { passwordHash, ...profile } = user;
    return profile;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.displayName !== undefined && { displayName: dto.displayName }),
        ...(dto.state !== undefined && { state: dto.state }),
        ...(dto.pincode !== undefined && { pincode: dto.pincode }),
      },
    });

    const { passwordHash, ...profile } = user;
    return profile;
  }

  async uploadAvatar(userId: string, fileBuffer: Buffer, mimetype: string) {
    const ext = mimetype.split('/')[1] || 'jpg';
    const key = `avatars/${userId}/${Date.now()}.${ext}`;

    await this.s3Service.uploadFile(key, fileBuffer, mimetype);
    const avatarUrl = await this.s3Service.getSignedUrl(key);

    await this.prisma.user.update({
      where: { id: userId },
      data: { avatarUrl: key }, // Store the key, generate signed URL on read
    });

    return { avatarUrl };
  }

  async getStats(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        totalGames: true,
        totalWins: true,
        winRate: true,
        skillRating: true,
        wallet: {
          select: { balance: true, totalDeposited: true, totalWithdrawn: true, totalWon: true },
        },
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async getPublicProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        skillRating: true,
        totalGames: true,
        totalWins: true,
        winRate: true,
        createdAt: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }
}
