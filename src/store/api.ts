import {
  type BaseQueryFn,
  createApi,
  type FetchArgs,
  fetchBaseQuery,
  type FetchBaseQueryError,
  type FetchBaseQueryMeta,
} from '@reduxjs/toolkit/query/react';
import type { AuthResponse } from '@/features/auth/types/auth.types';
import { broadcastAuthEvent } from '@/lib/auth-broadcast';
import { clearAuth, setCredentials } from './authSlice';
import type { AppDispatch, RootState } from './index';

const API_BASE_URL = `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000'}/api`;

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

let refreshInFlight: Promise<AuthResponse | null> | null = null;

function shouldSkipReauth(args: string | FetchArgs): boolean {
  const url = typeof args === 'string' ? args : args.url;
  return SKIP_REAUTH_PREFIXES.some((prefix) => url.startsWith(prefix));
}

export function refreshSessionSingleFlight(
  dispatch: AppDispatch,
): Promise<AuthResponse | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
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

        dispatch(setCredentials(authData));
        broadcastAuthEvent({ type: 'AUTH_UPDATED', payload: authData });
        return authData;
      } catch {
        return null;
      } finally {
        refreshInFlight = null;
      }
    })();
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
  const result = await rawBaseQuery(args, api, extraOptions);

  if (result.error?.status !== 401 || shouldSkipReauth(args)) {
    return result;
  }

  const refreshed = await refreshSessionSingleFlight(
    api.dispatch as AppDispatch,
  );
  if (!refreshed) {
    api.dispatch(clearAuth());
    api.dispatch(baseApi.util.resetApiState());
    broadcastAuthEvent({ type: 'LOGOUT' });
    return result;
  }

  return rawBaseQuery(args, api, extraOptions);
};

export function resetRefreshStateForTests(): void {
  refreshInFlight = null;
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
