'use client';

import { io, Socket } from 'socket.io-client';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4000';

class SocketManager {
  private sockets = new Map<string, Socket>();

  connect(namespace: string, token: string): Socket {
    const existing = this.sockets.get(namespace);
    if (existing?.connected) return existing;

    // Disconnect stale socket if exists
    existing?.disconnect();

    const socket = io(`${WS_URL}${namespace}`, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    socket.on('connect', () => {
      console.log(`[WS] Connected to ${namespace}`);
    });

    socket.on('disconnect', (reason) => {
      console.log(`[WS] Disconnected from ${namespace}: ${reason}`);
    });

    socket.on('connect_error', (err) => {
      console.error(`[WS] Connection error on ${namespace}:`, err.message);
    });

    this.sockets.set(namespace, socket);
    return socket;
  }

  getSocket(namespace: string): Socket | undefined {
    return this.sockets.get(namespace);
  }

  disconnect(namespace: string): void {
    const socket = this.sockets.get(namespace);
    if (socket) {
      socket.disconnect();
      this.sockets.delete(namespace);
    }
  }

  disconnectAll(): void {
    this.sockets.forEach((socket) => socket.disconnect());
    this.sockets.clear();
  }
}

export const socketManager = new SocketManager();
