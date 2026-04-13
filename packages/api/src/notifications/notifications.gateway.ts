import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
} from '@nestjs/websockets';
import { UseGuards, Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { WsJwtGuard } from '../websocket/ws-jwt.guard';
import { NotificationsService } from './notifications.service';
import { RedisService } from '../redis/redis.service';
import { ServerEvent } from '@skillwin/shared';

interface AuthenticatedSocket extends Socket {
  data: {
    user: {
      userId: string;
      email: string;
    };
  };
}

@UseGuards(WsJwtGuard)
@WebSocketGateway({ namespace: '/notifications', cors: { origin: '*' } })
export class NotificationsGateway
  implements OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(NotificationsGateway.name);

  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly redis: RedisService,
  ) {}

  afterInit(): void {
    // Register this gateway with the notifications service for push capability
    this.notificationsService.setGateway(this);
  }

  async handleConnection(client: AuthenticatedSocket): Promise<void> {
    const userId = client.data?.user?.userId;
    if (!userId) {
      client.disconnect();
      return;
    }

    // Join personal notification room
    client.join(`user:${userId}`);
    this.logger.log(`Notifications client connected: ${client.id} (user: ${userId})`);
  }

  async handleDisconnect(client: AuthenticatedSocket): Promise<void> {
    const userId = client.data?.user?.userId;
    if (!userId) return;

    client.leave(`user:${userId}`);
    this.logger.log(`Notifications client disconnected: ${client.id} (user: ${userId})`);
  }

  pushToUser(userId: string, notification: any): void {
    this.server.to(`user:${userId}`).emit(ServerEvent.NOTIFICATION, notification);
  }
}
