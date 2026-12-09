'use client';

import { useState } from 'react';
import { Provider } from 'react-redux';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { PwaProvider } from '@/components/providers/PwaProvider';
import { SocketProvider } from '@/components/providers/SocketProvider';
import { StorageSyncProvider } from '@/components/providers/StorageSyncProvider';
import { I18nProvider } from '@/lib/i18n';
import { AppStore, makeStore } from '@/store';
import { baseApi } from '@/store/api';

interface StoreHolder {
  api: typeof baseApi;
  store: AppStore;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [holder, setHolder] = useState<StoreHolder>(() => ({
    api: baseApi,
    store: makeStore(),
  }));

  let activeStore = holder.store;
  if (holder.api !== baseApi) {
    const nextStore = makeStore();
    activeStore = nextStore;
    setHolder({ api: baseApi, store: nextStore });
  }

  return (
    <Provider store={activeStore}>
      <I18nProvider>
        <StorageSyncProvider>
          <PwaProvider>
            <AuthProvider>
              <SocketProvider>{children}</SocketProvider>
            </AuthProvider>
          </PwaProvider>
        </StorageSyncProvider>
      </I18nProvider>
    </Provider>
  );
}
