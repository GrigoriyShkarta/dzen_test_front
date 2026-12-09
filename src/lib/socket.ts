import { io, Socket } from 'socket.io-client';

export interface ActiveSessionsEvent {
  count: number;
}

export interface InventoryChangedEvent {
  entity: 'order' | 'product';
  action: 'created' | 'deleted';
  orderId: number;
  productId?: number;
  timestamp: string;
}

const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  'http://localhost:4000';

let sharedSocket: Socket | null = null;

export function getSharedSocket(): Socket {
  if (!sharedSocket) {
    sharedSocket = io(WS_URL, {
      autoConnect: false,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });
  }
  return sharedSocket;
}

export function resetSharedSocketForTests(): void {
  if (sharedSocket) {
    sharedSocket.disconnect();
    sharedSocket = null;
  }
}
