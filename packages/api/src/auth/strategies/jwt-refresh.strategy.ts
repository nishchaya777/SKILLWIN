import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Request } from 'express';
import { RedisService } from '../../redis/redis.service';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(
    private configService: ConfigService,
    private redisService: RedisService,
  ) {
    const publicKey = configService.get<string>('jwt.publicKey');

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      passReqToCallback: true,
      ...(publicKey
        ? { secretOrKey: publicKey, algorithms: ['RS256'] }
        : { secretOrKey: configService.get<string>('jwt.secret'), algorithms: ['HS256'] }),
    });
  }

  async validate(req: Request, payload: { sub: string; email: string; type: string; jti: string }) {
    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Invalid token type');
    }

    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      throw new UnauthorizedException('Refresh token not provided');
    }

    const storedToken = await this.redisService.getRefreshToken(payload.sub, payload.jti);
    if (!storedToken) {
      // Token not in Redis = either expired, logged out, or stolen (reuse attack)
      // Invalidate ALL user tokens as a security measure
      await this.redisService.deleteAllUserTokens(payload.sub);
      throw new UnauthorizedException('Refresh token revoked — all sessions invalidated');
    }

    return { userId: payload.sub, email: payload.email, tokenId: payload.jti };
  }
}
