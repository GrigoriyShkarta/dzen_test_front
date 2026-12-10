import type { AuthResponse } from '@/features/auth/types/auth.types';

const AUTH_BROADCAST_CHANNEL = 'dzen_auth_sync';

export type AuthBroadcastEvent =
  | { type: 'AUTH_UPDATED'; payload: AuthResponse }
  | { type: 'LOGOUT' };

export function broadcastAuthEvent(event: AuthBroadcastEvent): void {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return;
  }

  try {
    const channel = new BroadcastChannel(AUTH_BROADCAST_CHANNEL);
    channel.postMessage(event);
    channel.close();
  } catch {
    // Ignore BroadcastChannel errors in restricted contexts
  }
}

export function subscribeAuthBroadcast(
  handler: (event: AuthBroadcastEvent) => void,
): () => void {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return () => {};
  }

  try {
    const channel = new BroadcastChannel(AUTH_BROADCAST_CHANNEL);
    const onMessage = (message: MessageEvent<AuthBroadcastEvent>) => {
      if (message.data && typeof message.data.type === 'string') {
        handler(message.data);
      }
    };
    channel.addEventListener('message', onMessage);
    return () => {
      channel.removeEventListener('message', onMessage);
      channel.close();
    };
  } catch {
    return () => {};
  }
}
