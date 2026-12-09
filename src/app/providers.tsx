'use client';

import { useState } from 'react';
import { Provider } from 'react-redux';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { PwaProvider } from '@/components/providers/PwaProvider';
import { SocketProvider } from '@/components/providers/SocketProvider';
import { StorageSyncProvider } from '@/components/providers/StorageSyncProvider';
import { I18nProvider } from '@/lib/i18n';
import { AppStore, makeStore } from '@/store';

export function Providers({ children }: { children: React.ReactNode }) {
  const [store] = useState<AppStore>(() => makeStore());

  return (
    <Provider store={store}>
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
