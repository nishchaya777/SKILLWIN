import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AdminGetUsersDto } from './dto/admin-get-users.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';

@Injectable()
export class AdminUsersService {
  private readonly logger = new Logger(AdminUsersService.name);

  constructor(private prisma: PrismaService) {}

  async getUsers(query: AdminGetUsersDto) {
    const { page = 1, limit = 20, search, status, kycStatus } = query;
    const skip = (page - 1) * limit;

    const where: any = {};

    // Search across username, email, and phone
    if (search) {
      where.OR = [
        { username: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
      ];
    }

    if (status) {
      where.status = status;
    }

    if (kycStatus) {
      where.kycStatus = kycStatus;
    }

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          username: true,
          email: true,
          phone: true,
          displayName: true,
          avatarUrl: true,
          status: true,
          kycStatus: true,
          emailVerified: true,
          phoneVerified: true,
          totalGames: true,
          totalWins: true,
          winRate: true,
          skillRating: true,
          state: true,
          createdAt: true,
          lastLoginAt: true,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: users,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getUserById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        wallet: {
          select: {
            id: true,
            balance: true,
            lockedBalance: true,
            totalDeposited: true,
            totalWithdrawn: true,
            totalWon: true,
            totalFeesPaid: true,
            currency: true,
          },
        },
        kycDocuments: {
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
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Get transaction count separately
    const transactionCount = await this.prisma.transaction.count({
      where: { userId: id },
    });

    const { passwordHash, ...userData } = user;

    return {
      ...userData,
      transactionCount,
    };
  }

  async updateUserStatus(adminId: string, userId: string, dto: UpdateUserStatusDto, req?: any) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, status: true, username: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const previousStatus = user.status;

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: { status: dto.status },
      select: {
        id: true,
        username: true,
        email: true,
        status: true,
        updatedAt: true,
      },
    });

    // Create audit log entry
    await this.createAuditLog(
      adminId,
      'user_status_change',
      'User',
      userId,
      {
        previousStatus,
        newStatus: dto.status,
        reason: dto.reason || null,
        username: user.username,
      },
      req,
    );

    this.logger.log(
      `Admin ${adminId} changed user ${userId} status: ${previousStatus} -> ${dto.status}`,
    );

    return updatedUser;
  }

  async createAuditLog(
    adminId: string,
    action: string,
    entityType: string,
    entityId: string,
    details: any,
    req?: any,
  ) {
    return this.prisma.auditLog.create({
      data: {
        adminId,
        action,
        entityType,
        entityId,
        details: details ?? {},
        ipAddress: req?.ip || req?.headers?.['x-forwarded-for'] || null,
        userAgent: req?.headers?.['user-agent'] || null,
      },
    });
  }
}
