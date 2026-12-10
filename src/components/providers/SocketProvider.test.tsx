import { act, render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  markLocalInventoryMutation,
  resetLocalMutationGuardForTests,
} from '@/lib/realtime/socket';
import { baseApi } from '@/store/api';
import { setCredentials } from '@/store/authSlice';
import { makeStore } from '@/store/index';
import {
  getInvalidationTagsForEvent,
  SOCKET_INVALIDATION_BATCH_MS,
  SocketProvider,
} from './SocketProvider';

type Listener = (...args: unknown[]) => void;

const socketListeners = new Map<string, Set<Listener>>();
const ioListeners = new Map<string, Set<Listener>>();

const mockSocket = {
  connected: false,
  auth: {} as Record<string, unknown>,
  on: vi.fn((event: string, cb: Listener) => {
    const set = socketListeners.get(event) ?? new Set<Listener>();
    set.add(cb);
    socketListeners.set(event, set);
  }),
  off: vi.fn((event: string, cb: Listener) => {
    socketListeners.get(event)?.delete(cb);
  }),
  emit: vi.fn(),
  connect: vi.fn(),
  disconnect: vi.fn(),
  io: {
    on: vi.fn((event: string, cb: Listener) => {
      const set = ioListeners.get(event) ?? new Set<Listener>();
      set.add(cb);
      ioListeners.set(event, set);
    }),
    off: vi.fn((event: string, cb: Listener) => {
      ioListeners.get(event)?.delete(cb);
    }),
  },
};

function emitSocketEvent(event: string, payload?: unknown) {
  socketListeners.get(event)?.forEach((cb) => cb(payload));
}

vi.mock('@/lib/realtime/socket', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/realtime/socket')>();
  return {
    ...actual,
    getSharedSocket: () => mockSocket,
  };
});

describe('SocketProvider cache invalidation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    socketListeners.clear();
    ioListeners.clear();
    mockSocket.connected = false;
    mockSocket.emit.mockClear();
    mockSocket.connect.mockClear();
    mockSocket.disconnect.mockClear();
    resetLocalMutationGuardForTests();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('selects minimal tag sets per entity and action', () => {
    const productTags = getInvalidationTagsForEvent({
      entity: 'product',
      action: 'created',
      orderId: 42,
      productId: 7,
      timestamp: '2026-12-10T10:00:00.000Z',
    });
    expect(productTags).not.toContainEqual({ type: 'Warehouses', id: 'LIST' });
    expect(productTags).toContainEqual({ type: 'Order', id: 42 });

    const orderCreatedTags = getInvalidationTagsForEvent({
      entity: 'order',
      action: 'created',
      orderId: 10,
      timestamp: '2026-12-10T10:00:00.000Z',
    });
    expect(orderCreatedTags).not.toContainEqual({
      type: 'Products',
      id: 'LIST',
    });
    expect(orderCreatedTags).toContainEqual({
      type: 'Warehouses',
      id: 'LIST',
    });
  });

  it('batches burst inventoryChanged events into a single invalidateTags dispatch', () => {
    const store = makeStore();
    const invalidateSpy = vi.spyOn(baseApi.util, 'invalidateTags');

    render(
      <Provider store={store}>
        <SocketProvider>
          <div>child</div>
        </SocketProvider>
      </Provider>,
    );

    act(() => {
      emitSocketEvent('inventoryChanged', {
        entity: 'product',
        action: 'created',
        orderId: 1,
        productId: 11,
        timestamp: '2026-12-10T10:00:00.000Z',
      });
      emitSocketEvent('inventoryChanged', {
        entity: 'product',
        action: 'created',
        orderId: 1,
        productId: 12,
        timestamp: '2026-12-10T10:00:00.100Z',
      });
      emitSocketEvent('inventoryChanged', {
        entity: 'order',
        action: 'created',
        orderId: 2,
        timestamp: '2026-12-10T10:00:00.150Z',
      });
    });

    expect(invalidateSpy).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(SOCKET_INVALIDATION_BATCH_MS);
    });

    expect(invalidateSpy).toHaveBeenCalledTimes(1);
    const batchedTags = invalidateSpy.mock.calls[0][0];
    expect(batchedTags).toEqual(
      expect.arrayContaining([
        { type: 'Products', id: 'LIST' },
        { type: 'Orders', id: 'LIST' },
        { type: 'Order', id: 1 },
        { type: 'Order', id: 2 },
        { type: 'Warehouses', id: 'LIST' },
      ]),
    );
  });

  it('suppresses duplicate invalidation for recent local mutations and resyncs on reconnect', () => {
    const store = makeStore();
    store.dispatch(
      setCredentials({
        accessToken: 'valid-token',
        user: {
          id: 1,
          email: 'demo@inventory.local',
          name: 'Demo',
          role: 'ADMIN',
        },
      }),
    );
    const invalidateSpy = vi.spyOn(baseApi.util, 'invalidateTags');

    render(
      <Provider store={store}>
        <SocketProvider>
          <div>child</div>
        </SocketProvider>
      </Provider>,
    );

    markLocalInventoryMutation('order', 'deleted', 55);

    act(() => {
      emitSocketEvent('inventoryChanged', {
        entity: 'order',
        action: 'deleted',
        orderId: 55,
        timestamp: '2026-12-10T10:00:00.000Z',
      });
      vi.advanceTimersByTime(SOCKET_INVALIDATION_BATCH_MS);
    });

    expect(invalidateSpy).not.toHaveBeenCalled();

    act(() => {
      emitSocketEvent('disconnect');
      emitSocketEvent('connect');
      vi.advanceTimersByTime(SOCKET_INVALIDATION_BATCH_MS);
    });

    expect(invalidateSpy).toHaveBeenCalledTimes(1);
    expect(invalidateSpy.mock.calls[0][0]).toEqual(
      expect.arrayContaining([
        { type: 'Orders', id: 'LIST' },
        { type: 'Products', id: 'LIST' },
        { type: 'Analytics', id: 'SUMMARY' },
      ]),
    );
  });
});
