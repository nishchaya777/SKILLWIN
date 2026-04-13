import { Injectable, ForbiddenException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

const CACHE_KEY = 'blocked_states';
const CACHE_TTL = 3600; // 1 hour

@Injectable()
export class GeofenceService {
  private readonly logger = new Logger(GeofenceService.name);

  constructor(
    private prisma: PrismaService,
    private redisService: RedisService,
  ) {}

  async isStateBlocked(stateName: string): Promise<boolean> {
    const blockedStates = await this.getBlockedStates();
    return blockedStates.some(
      (s) => s.stateName.toLowerCase() === stateName.toLowerCase() ||
             s.stateCode.toLowerCase() === stateName.toLowerCase(),
    );
  }

  async getBlockedStates() {
    // Check Redis cache
    const cached = await this.redisService.get(CACHE_KEY);
    if (cached) {
      return JSON.parse(cached) as Array<{ stateName: string; stateCode: string; reason: string }>;
    }

    // Query DB
    const states = await this.prisma.blockedState.findMany({
      where: { isActive: true },
      select: { stateName: true, stateCode: true, reason: true },
    });

    // Cache for 1 hour
    await this.redisService.set(CACHE_KEY, JSON.stringify(states), CACHE_TTL);

    return states;
  }

  async checkUserState(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { state: true },
    });

    if (user?.state) {
      const blocked = await this.isStateBlocked(user.state);
      if (blocked) {
        throw new ForbiddenException({
          message: 'Service not available in your state',
          code: 'USER_BLOCKED_STATE',
        });
      }
    }
  }

  async invalidateCache(): Promise<void> {
    await this.redisService.del(CACHE_KEY);
    this.logger.log('Geofence cache invalidated');
  }
}
