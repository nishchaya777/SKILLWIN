import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class OwnerJwtStrategy extends PassportStrategy(Strategy, 'owner-jwt') {
  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    const publicKey = configService.get<string>('jwt.publicKey');

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      ...(publicKey
        ? { secretOrKey: publicKey, algorithms: ['RS256'] }
        : { secretOrKey: configService.get<string>('jwt.secret'), algorithms: ['HS256'] }),
    });
  }

  async validate(payload: { sub: string; email: string; type: string }) {
    if (payload.type !== 'owner_access') {
      throw new UnauthorizedException('Invalid token type');
    }

    const owner = await this.prisma.propertyOwner.findUnique({
      where: { id: payload.sub },
    });

    if (!owner) {
      throw new UnauthorizedException('Property owner not found');
    }

    if (!owner.isActive) {
      throw new UnauthorizedException('Account is deactivated');
    }

    return { ownerId: payload.sub, email: payload.email };
  }
}
