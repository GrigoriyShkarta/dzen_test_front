import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  baseQueryWithReauth,
  notifyAuthSyncedFromBroadcast,
  refreshSessionSingleFlight,
  resetRefreshStateForTests,
} from './api';
import { setCredentials } from './authSlice';
import { makeStore } from './index';

describe('baseQueryWithReauth & refreshSessionSingleFlight', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetRefreshStateForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('attaches Bearer token, refreshes via httpOnly cookie on 401, retries once, and keeps token in memory only', async () => {
    const store = makeStore();
    store.dispatch(
      setCredentials({
        accessToken: 'expired-access-token',
        user: {
          id: 1,
          email: 'demo@inventory.local',
          name: 'Demo User',
          role: 'ADMIN',
        },
      }),
    );

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'Unauthorized' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            accessToken: 'fresh-access-token',
            user: {
              id: 1,
              email: 'demo@inventory.local',
              name: 'Demo User',
              role: 'ADMIN',
            },
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ id: 1, title: 'Order 1' }]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

    vi.stubGlobal('fetch', fetchMock);

    const result = await baseQueryWithReauth(
      '/orders',
      {
        signal: new AbortController().signal,
        abort: vi.fn(),
        dispatch: store.dispatch,
        getState: store.getState,
        extra: undefined,
        endpoint: 'getOrders',
        type: 'query',
      },
      {},
    );

    expect(result.data).toEqual([{ id: 1, title: 'Order 1' }]);
    expect(fetchMock).toHaveBeenCalledTimes(3);

    const firstReq = fetchMock.mock.calls[0][0] as Request;
    const refreshUrl = fetchMock.mock.calls[1][0] as string;
    const refreshInit = fetchMock.mock.calls[1][1] as RequestInit;
    const retryReq = fetchMock.mock.calls[2][0] as Request;

    expect(firstReq.headers.get('authorization')).toBe(
      'Bearer expired-access-token',
    );
    expect(refreshUrl).toContain('/auth/refresh');
    expect(refreshInit.credentials).toBe('include');
    expect(retryReq.headers.get('authorization')).toBe(
      'Bearer fresh-access-token',
    );
    expect(store.getState().auth.accessToken).toBe('fresh-access-token');
    expect(window.localStorage.length).toBe(0);
  });

  it('deduplicates concurrent refreshSessionSingleFlight calls into a single /auth/refresh request', async () => {
    const store = makeStore();
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          accessToken: 'shared-fresh-token',
          user: {
            id: 1,
            email: 'demo@inventory.local',
            name: 'Demo User',
            role: 'ADMIN',
          },
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const [res1, res2] = await Promise.all([
      refreshSessionSingleFlight(store.dispatch),
      refreshSessionSingleFlight(store.dispatch),
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(res1?.accessToken).toBe('shared-fresh-token');
    expect(res2?.accessToken).toBe('shared-fresh-token');
    expect(store.getState().auth.accessToken).toBe('shared-fresh-token');
  });

  it('clears auth when refresh fails with 401', async () => {
    const store = makeStore();
    store.dispatch(
      setCredentials({
        accessToken: 'expired-access-token',
        user: {
          id: 1,
          email: 'demo@inventory.local',
          name: 'Demo User',
          role: 'ADMIN',
        },
      }),
    );

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'Unauthorized' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'Refresh expired' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

    vi.stubGlobal('fetch', fetchMock);

    const result = await baseQueryWithReauth(
      '/orders',
      {
        signal: new AbortController().signal,
        abort: vi.fn(),
        dispatch: store.dispatch,
        getState: store.getState,
        extra: undefined,
        endpoint: 'getOrders',
        type: 'query',
      },
      {},
    );

    expect(result.error?.status).toBe(401);
    expect(store.getState().auth.status).toBe('unauthenticated');
    expect(store.getState().auth.accessToken).toBeNull();
  });

  it('reuses credentials broadcast by another tab while waiting on Web Lock without issuing a duplicate refresh', async () => {
    const store = makeStore();
    store.dispatch(
      setCredentials({
        accessToken: 'expired-token',
        user: {
          id: 1,
          email: 'demo@inventory.local',
          name: 'Demo User',
          role: 'ADMIN',
        },
      }),
    );

    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const requestLock = vi.fn(
      async (_name: string, callback: () => Promise<unknown>) => {
        notifyAuthSyncedFromBroadcast({
          accessToken: 'rotated-by-other-tab',
          user: {
            id: 1,
            email: 'demo@inventory.local',
            name: 'Demo User',
            role: 'ADMIN',
          },
        });
        return callback();
      },
    );

    Object.defineProperty(navigator, 'locks', {
      configurable: true,
      value: { request: requestLock },
    });

    const refreshed = await refreshSessionSingleFlight(
      store.dispatch,
      store.getState,
    );

    expect(requestLock).toHaveBeenCalledWith(
      'dzen_auth_refresh',
      expect.any(Function),
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(refreshed?.accessToken).toBe('rotated-by-other-tab');
    expect(store.getState().auth.accessToken).toBe('rotated-by-other-tab');

    Reflect.deleteProperty(navigator, 'locks');
  });
});
