import { Injectable, BadRequestException, UnauthorizedException, ConflictException, ForbiddenException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { UsersService } from '../users/users.service';
import { GeofenceService } from '../geofence/geofence.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { SendOtpDto } from './dto/send-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { ChangePasswordDto } from './dto/change-password.dto';

const BCRYPT_ROUNDS = 12;
const REFRESH_TOKEN_TTL = 30 * 24 * 60 * 60; // 30 days in seconds

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private redisService: RedisService,
    private configService: ConfigService,
    private usersService: UsersService,
    private geofenceService: GeofenceService,
  ) {}

  async register(dto: RegisterDto) {
    // 1. Age check (18+)
    const dob = new Date(dto.dateOfBirth);
    const age = this.calculateAge(dob);
    if (age < 18) {
      throw new BadRequestException({ message: 'Must be at least 18 years old', code: 'AUTH_UNDERAGE' });
    }

    // 2. Geofence check
    if (dto.state) {
      const blocked = await this.geofenceService.isStateBlocked(dto.state);
      if (blocked) {
        throw new ForbiddenException({ message: 'Service not available in your state', code: 'USER_BLOCKED_STATE' });
      }
    }

    // 3. Hash password
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    // 4. Create user + wallet in transaction
    const user = await this.prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          username: dto.username,
          email: dto.email.toLowerCase(),
          phone: dto.phone,
          passwordHash,
          displayName: dto.displayName || null,
          dateOfBirth: dob,
          state: dto.state,
          pincode: dto.pincode || null,
          phoneVerified: false,
          emailVerified: false,
        },
      });

      // Auto-create wallet
      await tx.wallet.create({
        data: { userId: newUser.id },
      });

      // Auto-create player lives
      const now = new Date();
      const sunday = new Date(now);
      sunday.setDate(now.getDate() - now.getDay());
      sunday.setHours(0, 0, 0, 0);

      await tx.playerLives.create({
        data: {
          userId: newUser.id,
          weekStartDate: sunday,
        },
      });

      return newUser;
    });

    // 5. Generate tokens
    const tokens = await this.generateTokenPair(user.id, user.email);

    // 6. Return
    return {
      ...tokens,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        displayName: user.displayName,
        kycStatus: user.kycStatus,
        emailVerified: user.emailVerified,
        phoneVerified: user.phoneVerified,
      },
    };
  }

  async login(dto: LoginDto) {
    // 1. Find user by email or phone
    const user = await this.usersService.findByEmailOrPhone(dto.identifier);
    if (!user) {
      throw new UnauthorizedException({ message: 'Invalid credentials', code: 'AUTH_INVALID_CREDENTIALS' });
    }

    // 2. Check password
    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException({ message: 'Invalid credentials', code: 'AUTH_INVALID_CREDENTIALS' });
    }

    // 3. Check status
    if (user.status === 'banned') {
      throw new ForbiddenException({ message: 'Account has been banned', code: 'USER_BANNED' });
    }
    if (user.status === 'suspended') {
      throw new ForbiddenException({ message: 'Account is suspended', code: 'USER_SUSPENDED' });
    }

    // 4. Geofence check
    if (user.state) {
      const blocked = await this.geofenceService.isStateBlocked(user.state);
      if (blocked) {
        throw new ForbiddenException({ message: 'Service not available in your state', code: 'USER_BLOCKED_STATE' });
      }
    }

    // 5. Update last login
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // 6. Generate tokens
    const tokens = await this.generateTokenPair(user.id, user.email);

    return {
      ...tokens,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        displayName: user.displayName,
        kycStatus: user.kycStatus,
        emailVerified: user.emailVerified,
        phoneVerified: user.phoneVerified,
      },
    };
  }

  async sendOtp(dto: SendOtpDto) {
    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Store in Redis with 5-minute TTL
    await this.redisService.setOtp(dto.phone, otp, 300);

    // In dev: log OTP (no SMS provider integration yet)
    this.logger.log(`[DEV] OTP for ${dto.phone}: ${otp}`);

    return { message: 'OTP sent successfully' };
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const storedOtp = await this.redisService.getOtp(dto.phone);

    if (!storedOtp) {
      throw new BadRequestException({ message: 'OTP expired or not found', code: 'OTP_EXPIRED' });
    }

    if (storedOtp !== dto.otp) {
      throw new BadRequestException({ message: 'Invalid OTP', code: 'OTP_INVALID' });
    }

    // Delete OTP after successful verification
    await this.redisService.deleteOtp(dto.phone);

    // Mark phone as verified if user exists
    const user = await this.prisma.user.findUnique({ where: { phone: dto.phone } });
    if (user) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { phoneVerified: true },
      });
    }

    return { verified: true };
  }

  async generateTokenPair(userId: string, email: string) {
    const tokenId = uuidv4();
    const config = this.configService;
    const privateKey = config.get<string>('jwt.privateKey');

    const signOptions = privateKey
      ? { algorithm: 'RS256' as const, privateKey }
      : { secret: config.get<string>('jwt.secret') };

    // Access token (15min)
    const accessToken = this.jwtService.sign(
      { sub: userId, email, type: 'access' },
      { ...signOptions, expiresIn: config.get<string>('jwt.accessExpiry', '15m') },
    );

    // Refresh token (30d)
    const refreshToken = this.jwtService.sign(
      { sub: userId, email, type: 'refresh', jti: tokenId },
      { ...signOptions, expiresIn: config.get<string>('jwt.refreshExpiry', '30d') },
    );

    // Store refresh token in Redis
    await this.redisService.setRefreshToken(userId, tokenId, refreshToken, REFRESH_TOKEN_TTL);

    return { accessToken, refreshToken };
  }

  async refreshTokens(userId: string, oldTokenId: string) {
    // Rotate: delete old, issue new
    await this.redisService.deleteRefreshToken(userId, oldTokenId);

    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    return this.generateTokenPair(user.id, user.email);
  }

  async logout(userId: string, tokenId?: string) {
    if (tokenId) {
      await this.redisService.deleteRefreshToken(userId, tokenId);
    }
  }

  async logoutAll(userId: string) {
    await this.redisService.deleteAllUserTokens(userId);
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });

    const passwordValid = await bcrypt.compare(dto.oldPassword, user.passwordHash);
    if (!passwordValid) {
      throw new BadRequestException({ message: 'Current password is incorrect', code: 'AUTH_INVALID_CREDENTIALS' });
    }

    const newHash = await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newHash },
    });

    // Invalidate all refresh tokens (force re-login on all devices)
    await this.redisService.deleteAllUserTokens(userId);
  }

  private calculateAge(dob: Date): number {
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    return age;
  }
}
