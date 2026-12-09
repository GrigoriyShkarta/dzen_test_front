'use client';

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  ActiveSessionsEvent,
  getSharedSocket,
  InventoryChangedEvent,
} from '@/lib/socket';
import { baseApi } from '@/store/api';
import { useAppDispatch } from '@/store/hooks';

export type SocketConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'disconnected';

interface SocketContextValue {
  activeSessions: number | null;
  status: SocketConnectionStatus;
}

const SocketContext = createContext<SocketContextValue>({
  activeSessions: null,
  status: 'connecting',
});

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const [activeSessions, setActiveSessions] = useState<number | null>(null);
  const [status, setStatus] = useState<SocketConnectionStatus>('connecting');

  useEffect(() => {
    const socket = getSharedSocket();

    const handleConnect = () => {
      setStatus('connected');
    };

    const handleDisconnect = () => {
      setStatus('disconnected');
    };

    const handleConnectError = () => {
      setStatus('disconnected');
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
      const isDeletedOrder =
        payload.entity === 'order' && payload.action === 'deleted';
      dispatch(
        baseApi.util.invalidateTags([
          { type: 'Orders', id: 'LIST' },
          ...(isDeletedOrder
            ? []
            : [{ type: 'Order' as const, id: payload.orderId }]),
          { type: 'Products', id: 'LIST' },
          { type: 'ProductTypes', id: 'LIST' },
        ]),
      );
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.io.on('reconnect_attempt', handleReconnectAttempt);
    socket.on('activeSessions', handleActiveSessions);
    socket.on('inventoryChanged', handleInventoryChanged);

    let connectedTimerId: number | undefined;
    if (!socket.connected) {
      socket.connect();
    } else {
      connectedTimerId = window.setTimeout(() => {
        setStatus('connected');
      }, 0);
    }

    return () => {
      if (connectedTimerId !== undefined) {
        window.clearTimeout(connectedTimerId);
      }
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.io.off('reconnect_attempt', handleReconnectAttempt);
      socket.off('activeSessions', handleActiveSessions);
      socket.off('inventoryChanged', handleInventoryChanged);
      socket.disconnect();
    };
  }, [dispatch]);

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
