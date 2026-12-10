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

const LOCAL_MUTATION_DEDUP_WINDOW_MS = 1_000;
const recentLocalMutations = new Map<string, number>();

export function markLocalInventoryMutation(
  entity: InventoryChangedEvent['entity'],
  action: InventoryChangedEvent['action'],
  orderId?: number,
): void {
  const key = `${entity}:${action}:${orderId ?? '*'}`;
  recentLocalMutations.set(key, Date.now());
}

export function isRecentLocalInventoryMutation(
  payload: Pick<InventoryChangedEvent, 'entity' | 'action' | 'orderId'>,
  now = Date.now(),
): boolean {
  for (const [key, ts] of recentLocalMutations.entries()) {
    if (now - ts > LOCAL_MUTATION_DEDUP_WINDOW_MS) {
      recentLocalMutations.delete(key);
    }
  }

  const exactKey = `${payload.entity}:${payload.action}:${payload.orderId}`;
  const wildcardKey = `${payload.entity}:${payload.action}:*`;
  const exactTs = recentLocalMutations.get(exactKey);
  if (exactTs !== undefined && now - exactTs <= LOCAL_MUTATION_DEDUP_WINDOW_MS) {
    recentLocalMutations.delete(exactKey);
    return true;
  }
  const wildcardTs = recentLocalMutations.get(wildcardKey);
  if (
    wildcardTs !== undefined &&
    now - wildcardTs <= LOCAL_MUTATION_DEDUP_WINDOW_MS
  ) {
    recentLocalMutations.delete(wildcardKey);
    return true;
  }
  return false;
}

export function resetLocalMutationGuardForTests(): void {
  recentLocalMutations.clear();
}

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
