import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { UseGuards, Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { WsJwtGuard } from '../websocket/ws-jwt.guard';
import { MatchmakingService } from './matchmaking.service';
import { RedisService } from '../redis/redis.service';
import {
  ClientEvent,
  ServerEvent,
  GameType,
  DEFAULT_CHESS_TIME_CONTROL,
} from '@skillwin/shared';

interface AuthenticatedSocket extends Socket {
  data: {
    user: {
      userId: string;
      email: string;
    };
  };
}

@UseGuards(WsJwtGuard)
@WebSocketGateway({ namespace: '/matchmaking', cors: { origin: '*' } })
export class MatchmakingGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(MatchmakingGateway.name);

  constructor(
    private readonly matchmakingService: MatchmakingService,
    private readonly redis: RedisService,
  ) {}

  async handleConnection(client: AuthenticatedSocket): Promise<void> {
    const userId = client.data?.user?.userId;
    if (!userId) {
      client.disconnect();
      return;
    }
    this.logger.log(`Matchmaking client connected: ${client.id} (user: ${userId})`);
  }

  async handleDisconnect(client: AuthenticatedSocket): Promise<void> {
    const userId = client.data?.user?.userId;
    if (!userId) return;

    // Auto-remove from queue on disconnect
    try {
      await this.matchmakingService.leaveQueue(userId, GameType.CHESS);
      this.logger.log(`User ${userId} auto-removed from queue on disconnect`);
    } catch (error: any) {
      this.logger.error(`Error removing ${userId} from queue: ${error.message}`);
    }
  }

  @SubscribeMessage(ClientEvent.QUEUE_JOIN)
  async handleJoinQueue(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { gameType?: string; timeControl?: any },
  ) {
    const userId = client.data.user.userId;
    const gameType = (payload?.gameType as GameType) || GameType.CHESS;
    const timeControl = payload?.timeControl || DEFAULT_CHESS_TIME_CONTROL;

    try {
      const result = await this.matchmakingService.joinQueue(userId, gameType, timeControl);

      if (result.matched && result.sessionId && result.opponentId) {
        // Notify both players
        client.emit(ServerEvent.QUEUE_MATCHED, {
          sessionId: result.sessionId,
          opponentId: result.opponentId,
        });

        // Notify the matched opponent via their socket
        const opponentSocketId = await this.redis.getUserSocket(result.opponentId);
        if (opponentSocketId) {
          this.server.to(opponentSocketId).emit(ServerEvent.QUEUE_MATCHED, {
            sessionId: result.sessionId,
            opponentId: userId,
          });
        }

        return { event: 'ack', data: { success: true, matched: true, sessionId: result.sessionId } };
      }

      // Not matched yet, send queue status
      client.emit(ServerEvent.QUEUE_STATUS, { status: 'searching', gameType });
      return { event: 'ack', data: { success: true, matched: false } };
    } catch (error: any) {
      this.logger.warn(`Queue join failed for ${userId}: ${error.message}`);
      client.emit(ServerEvent.ERROR, { message: error.message });
      return { event: 'ack', data: { success: false, error: error.message } };
    }
  }

  @SubscribeMessage(ClientEvent.QUEUE_LEAVE)
  async handleLeaveQueue(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { gameType?: string },
  ) {
    const userId = client.data.user.userId;
    const gameType = (payload?.gameType as GameType) || GameType.CHESS;

    try {
      await this.matchmakingService.leaveQueue(userId, gameType);
      client.emit(ServerEvent.QUEUE_STATUS, { status: 'left' });
      return { event: 'ack', data: { success: true } };
    } catch (error: any) {
      return { event: 'ack', data: { success: false, error: error.message } };
    }
  }
}
