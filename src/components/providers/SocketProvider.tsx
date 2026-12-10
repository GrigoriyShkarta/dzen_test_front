'use client';

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { broadcastAuthEvent } from '@/lib/auth-broadcast';
import {
  ActiveSessionsEvent,
  getSharedSocket,
  InventoryChangedEvent,
} from '@/lib/socket';
import { baseApi, refreshSessionSingleFlight } from '@/store/api';
import { clearAuth } from '@/store/authSlice';
import { useAppDispatch, useAppSelector } from '@/store/hooks';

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
  status: 'disconnected',
});

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const accessToken = useAppSelector((state) => state.auth.accessToken);
  const authStatus = useAppSelector((state) => state.auth.status);
  const [activeSessions, setActiveSessions] = useState<number | null>(null);
  const [status, setStatus] = useState<SocketConnectionStatus>('disconnected');
  const refreshingSocketRef = useRef(false);

  useEffect(() => {
    const socket = getSharedSocket();
    let timerId: number | undefined;

    if (authStatus !== 'authenticated' || !accessToken) {
      if (socket.connected) {
        socket.disconnect();
      }
      timerId = window.setTimeout(() => {
        setActiveSessions(null);
        setStatus('disconnected');
      }, 0);
      return () => {
        if (timerId !== undefined) {
          window.clearTimeout(timerId);
        }
      };
    }

    const handleConnect = () => {
      refreshingSocketRef.current = false;
      setStatus('connected');
    };

    const handleDisconnect = () => {
      setStatus('disconnected');
    };

    const handleConnectError = (error?: Error) => {
      setStatus('disconnected');
      if (
        error?.message === 'Unauthorized' &&
        !refreshingSocketRef.current
      ) {
        refreshingSocketRef.current = true;
        void refreshSessionSingleFlight(dispatch).then((refreshed) => {
          refreshingSocketRef.current = false;
          if (!refreshed) {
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
          { type: 'Analytics', id: 'SUMMARY' },
          { type: 'Warehouses', id: 'LIST' },
        ]),
      );
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.io.on('reconnect_attempt', handleReconnectAttempt);
    socket.on('activeSessions', handleActiveSessions);
    socket.on('inventoryChanged', handleInventoryChanged);

    socket.auth = { token: accessToken };

    if (!socket.connected) {
      timerId = window.setTimeout(() => {
        setStatus('connecting');
      }, 0);
      socket.connect();
    } else {
      socket.disconnect();
      timerId = window.setTimeout(() => {
        setStatus('connecting');
      }, 0);
      socket.connect();
    }

    return () => {
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.io.off('reconnect_attempt', handleReconnectAttempt);
      socket.off('activeSessions', handleActiveSessions);
      socket.off('inventoryChanged', handleInventoryChanged);
      socket.disconnect();
    };
  }, [accessToken, authStatus, dispatch]);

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
