import { Provider } from 'react-redux';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SocketProvider } from '@/components/providers/SocketProvider';
import { makeStore } from '@/store';
import { baseApi } from '@/store/api';
import { setCredentials } from '@/store/authSlice';
import { TopMenu } from './TopMenu';

type Listener = (...args: unknown[]) => void;

class MockSocket {
  connected = false;
  auth: Record<string, unknown> = {};
  private listeners = new Map<string, Set<Listener>>();
  io = {
    on: vi.fn((event: string, listener: Listener) => this.on(event, listener)),
    off: vi.fn((event: string, listener: Listener) =>
      this.off(event, listener),
    ),
  };

  on(event: string, listener: Listener) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)?.add(listener);
    return this;
  }

  off(event: string, listener: Listener) {
    this.listeners.get(event)?.delete(listener);
    return this;
  }

  emitLocal(event: string, ...args: unknown[]) {
    this.listeners.get(event)?.forEach((listener) => listener(...args));
  }

  connect = vi.fn(() => {
    this.connected = true;
    this.emitLocal('connect');
  });

  disconnect = vi.fn(() => {
    this.connected = false;
    this.emitLocal('disconnect');
  });
}

let mockSocket: MockSocket;

vi.mock('@/lib/socket', () => ({
  getSharedSocket: () => mockSocket,
}));

describe('TopMenu & SocketProvider', () => {
  beforeEach(() => {
    mockSocket = new MockSocket();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-08T14:15:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('does not connect Socket.IO while unauthenticated', () => {
    const store = makeStore();

    render(
      <Provider store={store}>
        <SocketProvider>
          <TopMenu />
        </SocketProvider>
      </Provider>,
    );

    expect(mockSocket.connect).not.toHaveBeenCalled();
    expect(screen.getByTestId('active-sessions-count')).toHaveTextContent('—');
  });

  it('updates real-time clock, displays Socket.IO activeSessions, and cleans up on unmount', () => {
    const store = makeStore();
    store.dispatch(
      setCredentials({
        accessToken: 'jwt-socket-token',
        user: {
          id: 1,
          email: 'demo@inventory.local',
          name: 'Demo User',
          role: 'ADMIN',
        },
      }),
    );
    const clearIntervalSpy = vi.spyOn(window, 'clearInterval');

    const { unmount } = render(
      <Provider store={store}>
        <SocketProvider>
          <TopMenu />
        </SocketProvider>
      </Provider>,
    );

    expect(mockSocket.connect).toHaveBeenCalledTimes(1);
    expect(mockSocket.auth).toEqual({ token: 'jwt-socket-token' });
    expect(screen.getByTestId('active-sessions-count')).toHaveTextContent('—');

    act(() => {
      mockSocket.emitLocal('activeSessions', { count: 4 });
    });
    expect(screen.getByTestId('active-sessions-count')).toHaveTextContent('4');

    act(() => {
      vi.advanceTimersByTime(0);
    });
    const initialTime = screen.getByLabelText('Текущие дата и время').textContent;
    expect(initialTime).not.toContain('--:--');

    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    const updatedTime = screen.getByLabelText('Текущие дата и время').textContent;
    expect(updatedTime).not.toBe(initialTime);

    unmount();
    expect(mockSocket.disconnect).toHaveBeenCalledTimes(1);
    expect(clearIntervalSpy).toHaveBeenCalled();
  });

  it('invalidates RTK Query cache tags when inventoryChanged event arrives', () => {
    const store = makeStore();
    store.dispatch(
      setCredentials({
        accessToken: 'jwt-socket-token',
        user: {
          id: 1,
          email: 'demo@inventory.local',
          name: 'Demo User',
          role: 'ADMIN',
        },
      }),
    );
    const dispatchSpy = vi.spyOn(store, 'dispatch');
    const invalidateSpy = vi.spyOn(baseApi.util, 'invalidateTags');

    render(
      <Provider store={store}>
        <SocketProvider>
          <TopMenu />
        </SocketProvider>
      </Provider>,
    );

    act(() => {
      mockSocket.emitLocal('inventoryChanged', {
        entity: 'order',
        action: 'created',
        orderId: 7,
        timestamp: '2026-12-08T14:20:00.000Z',
      });
    });

    expect(invalidateSpy).toHaveBeenCalledWith([
      { type: 'Orders', id: 'LIST' },
      { type: 'Order', id: 7 },
      { type: 'Products', id: 'LIST' },
      { type: 'ProductTypes', id: 'LIST' },
      { type: 'Analytics', id: 'SUMMARY' },
      { type: 'Warehouses', id: 'LIST' },
    ]);
    expect(dispatchSpy).toHaveBeenCalled();

    invalidateSpy.mockClear();

    act(() => {
      mockSocket.emitLocal('inventoryChanged', {
        entity: 'order',
        action: 'deleted',
        orderId: 7,
        timestamp: '2026-12-08T14:21:00.000Z',
      });
    });

    expect(invalidateSpy).toHaveBeenCalledWith([
      { type: 'Orders', id: 'LIST' },
      { type: 'Products', id: 'LIST' },
      { type: 'ProductTypes', id: 'LIST' },
      { type: 'Analytics', id: 'SUMMARY' },
      { type: 'Warehouses', id: 'LIST' },
    ]);
  });
});
