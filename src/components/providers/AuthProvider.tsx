'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { authApi } from '@/features/auth/api/authApi';
import {
  broadcastAuthEvent,
  subscribeAuthBroadcast,
} from '@/lib/auth-broadcast';
import {
  baseApi,
  notifyAuthSyncedFromBroadcast,
  refreshSessionSingleFlight,
} from '@/store/api';
import { clearAuth, setAuthStatus, setCredentials } from '@/store/authSlice';
import { useAppDispatch, useAppSelector } from '@/store/hooks';

interface AuthActionsContextValue {
  logout: () => Promise<void>;
}

const AuthActionsContext = createContext<AuthActionsContextValue>({
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const authStatus = useAppSelector((state) => state.auth.status);
  const bootstrappedRef = useRef(false);

  useEffect(() => {
    if (bootstrappedRef.current) {
      return;
    }
    bootstrappedRef.current = true;

    const bootstrapAuth = async () => {
      dispatch(setAuthStatus('checking'));
      const refreshed = await refreshSessionSingleFlight(dispatch);
      if (!refreshed) {
        dispatch(clearAuth());
      }
    };

    void bootstrapAuth();
  }, [dispatch]);

  useEffect(() => {
    return subscribeAuthBroadcast((event) => {
      if (event.type === 'LOGOUT') {
        dispatch(clearAuth());
        dispatch(baseApi.util.resetApiState());
        return;
      }

      if (event.type === 'AUTH_UPDATED') {
        notifyAuthSyncedFromBroadcast(event.payload);
        dispatch(setCredentials(event.payload));
      }
    });
  }, [dispatch]);

  useEffect(() => {
    if (authStatus === 'idle' || authStatus === 'checking') {
      return;
    }

    const isLoginRoute = pathname === '/login';
    if (authStatus === 'unauthenticated' && !isLoginRoute) {
      router.replace('/login');
    } else if (authStatus === 'authenticated' && isLoginRoute) {
      router.replace('/orders');
    }
  }, [authStatus, pathname, router]);

  const logout = useCallback(async () => {
    try {
      await dispatch(authApi.endpoints.logout.initiate()).unwrap();
    } catch {
      // Clear client session even if server logout fails
    } finally {
      broadcastAuthEvent({ type: 'LOGOUT' });
      dispatch(clearAuth());
      dispatch(baseApi.util.resetApiState());
      router.replace('/login');
    }
  }, [dispatch, router]);

  const contextValue = useMemo(() => ({ logout }), [logout]);

  return (
    <AuthActionsContext.Provider value={contextValue}>
      {children}
    </AuthActionsContext.Provider>
  );
}

export function useAuthActions(): AuthActionsContextValue {
  return useContext(AuthActionsContext);
}
