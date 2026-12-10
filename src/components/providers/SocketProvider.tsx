'use client';

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { broadcastAuthEvent } from '@/lib/realtime/auth-broadcast';
import {
  ActiveSessionsEvent,
  getSharedSocket,
  InventoryChangedEvent,
  isRecentLocalInventoryMutation,
} from '@/lib/realtime/socket';
import { baseApi, refreshSessionSingleFlight } from '@/store/api';
import { clearAuth } from '@/store/authSlice';
import { useAppDispatch, useAppSelector } from '@/store/hooks';

export type SocketConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'disconnected';

export type InventoryInvalidationTag =
  | { type: 'Orders'; id: 'LIST' }
  | { type: 'Order'; id: number }
  | { type: 'Products'; id: 'LIST' }
  | { type: 'ProductTypes'; id: 'LIST' }
  | { type: 'Analytics'; id: 'SUMMARY' }
  | { type: 'Warehouses'; id: 'LIST' };

export const SOCKET_INVALIDATION_BATCH_MS = 250;

export function getInvalidationTagsForEvent(
  payload: InventoryChangedEvent,
): InventoryInvalidationTag[] {
  if (payload.entity === 'order') {
    const tags: InventoryInvalidationTag[] = [
      { type: 'Orders', id: 'LIST' },
      { type: 'Analytics', id: 'SUMMARY' },
      { type: 'Warehouses', id: 'LIST' },
    ];
    if (payload.action === 'deleted') {
      tags.push({ type: 'Products', id: 'LIST' });
      tags.push({ type: 'ProductTypes', id: 'LIST' });
    } else {
      tags.push({ type: 'Order', id: payload.orderId });
    }
    return tags;
  }

  return [
    { type: 'Products', id: 'LIST' },
    { type: 'ProductTypes', id: 'LIST' },
    { type: 'Orders', id: 'LIST' },
    { type: 'Order', id: payload.orderId },
    { type: 'Analytics', id: 'SUMMARY' },
  ];
}

interface SocketContextValue {
  activeSessions: number | null;
  status: SocketConnectionStatus;
}

const SocketContext = createContext<SocketContextValue>({
  activeSessions: null,
  status: 'disconnected',
});

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const accessToken = useAppSelector((state) => state.auth.accessToken);
  const authStatus = useAppSelector((state) => state.auth.status);
  const [activeSessions, setActiveSessions] = useState<number | null>(null);
  const [status, setStatus] = useState<SocketConnectionStatus>('disconnected');
  const refreshingSocketRef = useRef(false);
  const accessTokenRef = useRef<string | null>(accessToken);
  const wasAuthenticatedRef = useRef(false);
  const hadDisconnectRef = useRef(false);

  // Effect 1: Single persistent Socket.IO connection lifecycle (connects even before login for presence)
  useEffect(() => {
    const socket = getSharedSocket();
    let timerId: number | undefined;
    let batchTimerId: number | undefined;
    const pendingTags = new Map<string, InventoryInvalidationTag>();

    const flushPendingInvalidations = () => {
      batchTimerId = undefined;
      if (pendingTags.size === 0) {
        return;
      }
      const tagsToInvalidate = Array.from(pendingTags.values());
      pendingTags.clear();
      dispatch(baseApi.util.invalidateTags(tagsToInvalidate));
    };

    const enqueueInvalidationTags = (tags: InventoryInvalidationTag[]) => {
      for (const tag of tags) {
        pendingTags.set(`${tag.type}:${tag.id}`, tag);
      }
      if (batchTimerId === undefined) {
        batchTimerId = window.setTimeout(
          flushPendingInvalidations,
          SOCKET_INVALIDATION_BATCH_MS,
        );
      }
    };

    const handleConnect = () => {
      refreshingSocketRef.current = false;
      setStatus('connected');
      if (accessTokenRef.current) {
        socket.emit('auth:refresh', { token: accessTokenRef.current });
        if (hadDisconnectRef.current) {
          hadDisconnectRef.current = false;
          enqueueInvalidationTags([
            { type: 'Orders', id: 'LIST' },
            { type: 'Products', id: 'LIST' },
            { type: 'Analytics', id: 'SUMMARY' },
          ]);
        }
      }
      socket.emit('sessions:sync');
    };

    const handleDisconnect = () => {
      hadDisconnectRef.current = true;
      setStatus('disconnected');
    };

    const handleConnectError = (error?: Error) => {
      hadDisconnectRef.current = true;
      setStatus('disconnected');
      if (
        error?.message === 'Unauthorized' &&
        accessTokenRef.current &&
        !refreshingSocketRef.current
      ) {
        refreshingSocketRef.current = true;
        void refreshSessionSingleFlight(dispatch).then((refreshed) => {
          refreshingSocketRef.current = false;
          if (refreshed?.accessToken) {
            accessTokenRef.current = refreshed.accessToken;
            socket.auth = { token: refreshed.accessToken };
            if (!socket.connected) {
              socket.connect();
            }
          } else {
            broadcastAuthEvent({ type: 'LOGOUT' });
            dispatch(clearAuth());
            dispatch(baseApi.util.resetApiState());
          }
        });
      }
    };

    const handleReconnectAttempt = () => {
      setStatus('connecting');
    };

    const handleActiveSessions = (payload: ActiveSessionsEvent) => {
      if (typeof payload?.count === 'number') {
        setActiveSessions(payload.count);
      }
    };

    const handleInventoryChanged = (payload: InventoryChangedEvent) => {
      if (!payload || typeof payload.orderId !== 'number') {
        return;
      }
      if (isRecentLocalInventoryMutation(payload)) {
        return;
      }
      enqueueInvalidationTags(getInvalidationTagsForEvent(payload));
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.io.on('reconnect_attempt', handleReconnectAttempt);
    socket.on('activeSessions', handleActiveSessions);
    socket.on('inventoryChanged', handleInventoryChanged);

    socket.auth = accessTokenRef.current
      ? { token: accessTokenRef.current }
      : {};

    if (!socket.connected) {
      timerId = window.setTimeout(() => {
        setStatus('connecting');
      }, 0);
      socket.connect();
    } else {
      timerId = window.setTimeout(() => {
        setStatus('connected');
      }, 0);
      socket.emit('sessions:sync');
    }

    return () => {
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
      if (batchTimerId !== undefined) {
        window.clearTimeout(batchTimerId);
      }
      pendingTags.clear();
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.io.off('reconnect_attempt', handleReconnectAttempt);
      socket.off('activeSessions', handleActiveSessions);
      socket.off('inventoryChanged', handleInventoryChanged);
      socket.disconnect();
    };
  }, [dispatch]);

  // Effect 2: Sync JWT token changes over the existing socket without disconnecting/flickering
  useEffect(() => {
    const socket = getSharedSocket();
    const isAuthenticated =
      authStatus === 'authenticated' && Boolean(accessToken);

    accessTokenRef.current = isAuthenticated ? accessToken : null;
    socket.auth =
      isAuthenticated && accessToken ? { token: accessToken } : {};

    if (isAuthenticated && accessToken) {
      wasAuthenticatedRef.current = true;
      if (socket.connected) {
        socket.emit('auth:refresh', { token: accessToken });
      } else {
        socket.connect();
      }
    } else if (wasAuthenticatedRef.current) {
      wasAuthenticatedRef.current = false;
      if (socket.connected) {
        socket.emit('auth:logout');
      } else {
        socket.connect();
      }
    }
  }, [accessToken, authStatus]);

  const value = useMemo(
    () => ({
      activeSessions,
      status,
    }),
    [activeSessions, status],
  );

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
}

export function useActiveSessions(): SocketContextValue {
  return useContext(SocketContext);
}
