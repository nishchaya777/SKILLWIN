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
import { GamesService } from './games.service';
import { RedisService } from '../redis/redis.service';
import { ClientEvent, ServerEvent, DISCONNECT_TIMEOUT_MS } from '@skillwin/shared';

interface AuthenticatedSocket extends Socket {
  data: {
    user: {
      userId: string;
      email: string;
    };
  };
}

@UseGuards(WsJwtGuard)
@WebSocketGateway({ namespace: '/game', cors: { origin: '*' } })
export class GamesGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(GamesGateway.name);
  private disconnectTimers = new Map<string, NodeJS.Timeout>();

  constructor(
    private readonly gamesService: GamesService,
    private readonly redis: RedisService,
  ) {}

  async handleConnection(client: AuthenticatedSocket): Promise<void> {
    try {
      const userId = client.data?.user?.userId;
      if (!userId) {
        this.logger.warn(`Connection attempt without auth: ${client.id}`);
        client.disconnect();
        return;
      }

      // Store userId -> socketId mapping in Redis
      await this.redis.setUserSocket(userId, client.id);
      this.logger.log(`Client connected: ${client.id} (user: ${userId})`);

      // Clear any pending disconnect timer
      this.clearDisconnectTimer(userId);

      // Check if user has an active session and rejoin the room
      const activeSessionId = await this.redis.getUserActiveSession(userId);
      if (activeSessionId) {
        await this.joinSessionRoom(activeSessionId, client.id);
        this.logger.log(`User ${userId} auto-rejoined session room: ${activeSessionId}`);
      }
    } catch (error: any) {
      this.logger.error(`Error in handleConnection: ${error.message}`);
    }
  }

  async handleDisconnect(client: AuthenticatedSocket): Promise<void> {
    try {
      const userId = client.data?.user?.userId;
      if (!userId) return;

      await this.redis.deleteUserSocket(userId);
      this.logger.log(`Client disconnected: ${client.id} (user: ${userId})`);

      // Check if user had an active session
      const activeSessionId = await this.redis.getUserActiveSession(userId);
      if (!activeSessionId) return;

      // Notify opponent about disconnection
      this.emitToSession(activeSessionId, ServerEvent.GAME_OPPONENT_DISCONNECTED, {
        userId,
        sessionId: activeSessionId,
      });

      // Start a disconnect timer - if user doesn't reconnect, they lose
      const timer = setTimeout(async () => {
        try {
          await this.gamesService.handleDisconnect(activeSessionId, userId);
          this.emitToSession(activeSessionId, ServerEvent.GAME_END, {
            sessionId: activeSessionId,
            result: 'abandoned',
            reason: 'Player disconnected',
            disconnectedUserId: userId,
          });
        } catch (err: any) {
          this.logger.error(`Error handling disconnect timeout: ${err.message}`);
        }
        this.disconnectTimers.delete(userId);
      }, DISCONNECT_TIMEOUT_MS);

      this.disconnectTimers.set(userId, timer);
    } catch (error: any) {
      this.logger.error(`Error in handleDisconnect: ${error.message}`);
    }
  }

  @SubscribeMessage(ClientEvent.GAME_MOVE)
  async handleMove(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { sessionId: string; move: string; clientMetadata?: Record<string, any> },
  ) {
    const userId = client.data.user.userId;

    try {
      const stateUpdate = await this.gamesService.makeMove(
        payload.sessionId,
        userId,
        payload.move,
        payload.clientMetadata,
      );

      // Broadcast the move to both players in the session room
      this.emitToSession(payload.sessionId, ServerEvent.GAME_MOVE, stateUpdate);

      // If game is over, emit game end
      if (stateUpdate.isGameOver) {
        this.emitToSession(payload.sessionId, ServerEvent.GAME_END, {
          sessionId: stateUpdate.sessionId,
          result: stateUpdate.result,
          winnerId: stateUpdate.winnerId,
          fen: stateUpdate.fen,
        });
      }

      return { event: 'ack', data: { success: true } };
    } catch (error: any) {
      this.logger.warn(`Invalid move from ${userId}: ${error.message}`);
      client.emit(ServerEvent.GAME_INVALID_MOVE, {
        sessionId: payload.sessionId,
        error: error.message,
      });
      return { event: 'ack', data: { success: false, error: error.message } };
    }
  }

  @SubscribeMessage(ClientEvent.GAME_RESIGN)
  async handleResign(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { sessionId: string },
  ) {
    const userId = client.data.user.userId;

    try {
      await this.gamesService.handleResignation(payload.sessionId, userId);

      this.emitToSession(payload.sessionId, ServerEvent.GAME_END, {
        sessionId: payload.sessionId,
        result: 'resignation',
        resignedUserId: userId,
      });

      return { event: 'ack', data: { success: true } };
    } catch (error: any) {
      this.logger.error(`Error handling resignation: ${error.message}`);
      return { event: 'ack', data: { success: false, error: error.message } };
    }
  }

  @SubscribeMessage(ClientEvent.GAME_DRAW_OFFER)
  async handleDrawOffer(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { sessionId: string },
  ) {
    const userId = client.data.user.userId;

    try {
      const opponentSocketId = await this.getOpponentSocketId(payload.sessionId, userId);
      if (opponentSocketId) {
        this.server.to(opponentSocketId).emit(ServerEvent.GAME_DRAW_OFFERED, {
          sessionId: payload.sessionId,
          offeredBy: userId,
        });
      }

      return { event: 'ack', data: { success: true } };
    } catch (error: any) {
      this.logger.error(`Error handling draw offer: ${error.message}`);
      return { event: 'ack', data: { success: false, error: error.message } };
    }
  }

  @SubscribeMessage(ClientEvent.GAME_DRAW_ACCEPT)
  async handleDrawAccept(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { sessionId: string },
  ) {
    try {
      await this.gamesService.handleDrawAgreement(payload.sessionId);

      this.emitToSession(payload.sessionId, ServerEvent.GAME_END, {
        sessionId: payload.sessionId,
        result: 'draw_agreement',
      });

      return { event: 'ack', data: { success: true } };
    } catch (error: any) {
      this.logger.error(`Error handling draw accept: ${error.message}`);
      return { event: 'ack', data: { success: false, error: error.message } };
    }
  }

  @SubscribeMessage(ClientEvent.GAME_DRAW_DECLINE)
  async handleDrawDecline(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { sessionId: string },
  ) {
    const userId = client.data.user.userId;

    try {
      const opponentSocketId = await this.getOpponentSocketId(payload.sessionId, userId);
      if (opponentSocketId) {
        this.server.to(opponentSocketId).emit(ServerEvent.GAME_DRAW_DECLINED, {
          sessionId: payload.sessionId,
          declinedBy: userId,
        });
      }

      return { event: 'ack', data: { success: true } };
    } catch (error: any) {
      this.logger.error(`Error handling draw decline: ${error.message}`);
      return { event: 'ack', data: { success: false, error: error.message } };
    }
  }

  @SubscribeMessage(ClientEvent.GAME_RECONNECT)
  async handleReconnect(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { sessionId: string },
  ) {
    const userId = client.data.user.userId;

    try {
      // Clear any pending disconnect timer
      this.clearDisconnectTimer(userId);

      // Rejoin the session room
      await this.joinSessionRoom(payload.sessionId, client.id);

      // Get current game state
      const state = await this.gamesService.handleReconnect(payload.sessionId, userId);
      if (!state) {
        client.emit(ServerEvent.ERROR, {
          message: 'Game session not found or already ended',
        });
        return { event: 'ack', data: { success: false } };
      }

      // Send state to reconnected player
      client.emit(ServerEvent.GAME_STATE, state);

      // Notify opponent that player reconnected
      this.emitToSession(payload.sessionId, ServerEvent.GAME_OPPONENT_RECONNECTED, {
        userId,
        sessionId: payload.sessionId,
      });

      return { event: 'ack', data: { success: true } };
    } catch (error: any) {
      this.logger.error(`Error handling reconnect: ${error.message}`);
      return { event: 'ack', data: { success: false, error: error.message } };
    }
  }

  // ── Helper Methods ──────────────────────────────────────────────

  async joinSessionRoom(sessionId: string, ...socketIds: string[]): Promise<void> {
    const roomName = `game:${sessionId}`;
    for (const socketId of socketIds) {
      const socket = this.server.sockets.sockets.get(socketId);
      if (socket) {
        socket.join(roomName);
      }
    }
  }

  emitToSession(sessionId: string, event: string, data: any): void {
    const roomName = `game:${sessionId}`;
    this.server.to(roomName).emit(event, data);
  }

  async getOpponentSocketId(sessionId: string, userId: string): Promise<string | null> {
    const gameState = await this.redis.getGameState<{
      player1Id: string;
      player2Id: string;
    }>(sessionId);

    if (!gameState) return null;

    const opponentId =
      userId === gameState.player1Id ? gameState.player2Id : gameState.player1Id;

    return this.redis.getUserSocket(opponentId);
  }

  private clearDisconnectTimer(userId: string): void {
    const existing = this.disconnectTimers.get(userId);
    if (existing) {
      clearTimeout(existing);
      this.disconnectTimers.delete(userId);
    }
  }
}
