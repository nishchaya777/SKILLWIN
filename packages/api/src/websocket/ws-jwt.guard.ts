import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WsException } from '@nestjs/websockets';
import * as jwt from 'jsonwebtoken';
import type { Socket } from 'socket.io';

@Injectable()
export class WsJwtGuard implements CanActivate {
  private readonly logger = new Logger(WsJwtGuard.name);

  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const client: Socket = context.switchToWs().getClient();

    const token =
      client.handshake.auth?.token ||
      client.handshake.headers?.authorization?.split(' ')[1];

    if (!token) {
      throw new WsException('Authentication token not provided');
    }

    try {
      const publicKey = this.configService.get<string>('jwt.publicKey');
      const secret = this.configService.get<string>('jwt.secret');

      const payload: any = publicKey
        ? jwt.verify(token, publicKey, { algorithms: ['RS256'] })
        : jwt.verify(token, secret!, { algorithms: ['HS256'] });

      if (payload.type !== 'access') {
        throw new WsException('Invalid token type');
      }

      client.data.user = { userId: payload.sub, email: payload.email };
      return true;
    } catch (error: any) {
      this.logger.warn(`WS auth failed: ${error.message}`);
      throw new WsException('Authentication failed');
    }
  }
}
