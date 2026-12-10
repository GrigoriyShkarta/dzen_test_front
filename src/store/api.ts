import {
  type BaseQueryFn,
  createApi,
  type FetchArgs,
  fetchBaseQuery,
  type FetchBaseQueryError,
  type FetchBaseQueryMeta,
} from '@reduxjs/toolkit/query/react';
import type { AuthResponse } from '@/features/auth/types/auth.types';
import { broadcastAuthEvent } from '@/lib/realtime/auth-broadcast';
import {
  extractGraphQLErrors,
  isGraphQLRequest,
  isGraphQLUnauthenticated,
} from '@/lib/api/graphql';
import { clearAuth, setCredentials } from './authSlice';
import type { AppDispatch, RootState } from './index';

// Use same-origin /api path in the browser (proxied via next.config.ts rewrites)
// so httpOnly refresh cookies stay first-party across Vercel + Render deployments.
const API_BASE_URL =
  typeof window !== 'undefined' &&
  window.location?.origin &&
  window.location.origin !== 'null'
    ? `${window.location.origin}/api`
    : `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000'}/api`;

const SKIP_REAUTH_PREFIXES = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
];

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  credentials: 'include',
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth?.accessToken;
    if (token && !headers.has('authorization')) {
      headers.set('authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

const AUTH_REFRESH_LOCK_NAME = 'dzen_auth_refresh';

let refreshInFlight: Promise<AuthResponse | null> | null = null;
let lastSyncedAuth: { auth: AuthResponse; syncedAt: number } | null = null;

function shouldSkipReauth(args: string | FetchArgs): boolean {
  const url = typeof args === 'string' ? args : args.url;
  return SKIP_REAUTH_PREFIXES.some((prefix) => url.startsWith(prefix));
}

export function notifyAuthSyncedFromBroadcast(auth: AuthResponse): void {
  lastSyncedAuth = { auth, syncedAt: Date.now() };
}

async function withCrossTabRefreshLock<T>(fn: () => Promise<T>): Promise<T> {
  if (
    typeof navigator !== 'undefined' &&
    'locks' in navigator &&
    typeof navigator.locks?.request === 'function'
  ) {
    return navigator.locks.request(AUTH_REFRESH_LOCK_NAME, () => fn());
  }
  return fn();
}

export function refreshSessionSingleFlight(
  dispatch: AppDispatch,
  getState?: () => RootState,
): Promise<AuthResponse | null> {
  if (!refreshInFlight) {
    const startedAt = Date.now();
    const tokenBeforeLock = getState?.().auth?.accessToken ?? null;

    refreshInFlight = withCrossTabRefreshLock(async () => {
      try {
        // Another browser tab may have completed token rotation while we waited for the Web Lock.
        if (
          lastSyncedAuth &&
          lastSyncedAuth.syncedAt >= startedAt &&
          lastSyncedAuth.auth.accessToken !== tokenBeforeLock
        ) {
          dispatch(setCredentials(lastSyncedAuth.auth));
          return lastSyncedAuth.auth;
        }

        const currentAuth = getState?.().auth;
        if (
          currentAuth?.accessToken &&
          currentAuth.user &&
          currentAuth.accessToken !== tokenBeforeLock
        ) {
          return {
            accessToken: currentAuth.accessToken,
            user: currentAuth.user,
          };
        }

        const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
        });

        if (!response.ok) {
          return null;
        }

        const authData = (await response.json()) as AuthResponse;
        if (!authData?.accessToken || !authData?.user) {
          return null;
        }

        lastSyncedAuth = { auth: authData, syncedAt: Date.now() };
        dispatch(setCredentials(authData));
        broadcastAuthEvent({ type: 'AUTH_UPDATED', payload: authData });
        return authData;
      } catch {
        return null;
      } finally {
        refreshInFlight = null;
      }
    });
  }

  return refreshInFlight;
}

export const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError,
  object,
  FetchBaseQueryMeta
> = async (args, api, extraOptions) => {
  const execute = async () => {
    const response = await rawBaseQuery(args, api, extraOptions);

    if (!response.error && isGraphQLRequest(args)) {
      const gqlErrors = extractGraphQLErrors(response.data);
      if (gqlErrors) {
        if (isGraphQLUnauthenticated(gqlErrors)) {
          return {
            error: {
              status: 401,
              data: gqlErrors[0]?.message ?? 'Authentication required',
            } as FetchBaseQueryError,
            meta: response.meta,
          };
        }

        return {
          error: {
            status: 'CUSTOM_ERROR',
            error: gqlErrors[0]?.message ?? 'GraphQL request failed',
            data: gqlErrors,
          } as FetchBaseQueryError,
          meta: response.meta,
        };
      }
    }

    return response;
  };

  const result = await execute();

  if (result.error?.status !== 401 || shouldSkipReauth(args)) {
    return result;
  }

  const refreshed = await refreshSessionSingleFlight(
    api.dispatch as AppDispatch,
    () => api.getState() as RootState,
  );
  if (!refreshed) {
    api.dispatch(clearAuth());
    api.dispatch(baseApi.util.resetApiState());
    broadcastAuthEvent({ type: 'LOGOUT' });
    return result;
  }

  return execute();
};

export function resetRefreshStateForTests(): void {
  refreshInFlight = null;
  lastSyncedAuth = null;
}

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'Orders',
    'Order',
    'Products',
    'ProductTypes',
    'Auth',
    'Analytics',
    'Warehouses',
  ],
  endpoints: () => ({}),
});
