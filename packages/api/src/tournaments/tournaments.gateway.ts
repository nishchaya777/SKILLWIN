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
import { ClientEvent, ServerEvent } from '@skillwin/shared';

interface AuthenticatedSocket extends Socket {
  data: {
    user: {
      userId: string;
      email: string;
    };
  };
}

@UseGuards(WsJwtGuard)
@WebSocketGateway({ namespace: '/tournament', cors: { origin: '*' } })
export class TournamentsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(TournamentsGateway.name);

  async handleConnection(client: AuthenticatedSocket): Promise<void> {
    const userId = client.data?.user?.userId;
    if (!userId) {
      client.disconnect();
      return;
    }
    this.logger.log(`Tournament client connected: ${client.id} (user: ${userId})`);
  }

  async handleDisconnect(client: AuthenticatedSocket): Promise<void> {
    const userId = client.data?.user?.userId;
    if (!userId) return;
    this.logger.log(`Tournament client disconnected: ${client.id}`);
  }

  @SubscribeMessage(ClientEvent.TOURNAMENT_JOIN_ROOM)
  handleJoinRoom(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { tournamentId: string },
  ) {
    const roomName = `tournament:${payload.tournamentId}`;
    client.join(roomName);
    return { event: 'ack', data: { success: true, room: roomName } };
  }

  broadcastRoundUpdate(tournamentId: string, roundData: any): void {
    const roomName = `tournament:${tournamentId}`;
    this.server.to(roomName).emit(ServerEvent.TOURNAMENT_ROUND_START, roundData);
  }

  broadcastTournamentUpdate(tournamentId: string, data: any): void {
    const roomName = `tournament:${tournamentId}`;
    this.server.to(roomName).emit(ServerEvent.TOURNAMENT_UPDATE, data);
  }

  notifyEliminated(tournamentId: string, userId: string): void {
    const roomName = `tournament:${tournamentId}`;
    this.server.to(roomName).emit(ServerEvent.TOURNAMENT_ELIMINATED, { userId });
  }
}
