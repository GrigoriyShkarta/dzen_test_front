'use client';

import { usePathname } from 'next/navigation';
import { NavigationMenu } from '@/components/layout/navigation-menu/NavigationMenu';
import { TopMenu } from '@/components/layout/top-menu/TopMenu';
import { Loader } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { useAppSelector } from '@/store/hooks';
import styles from './AppShell.module.scss';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const authStatus = useAppSelector((state) => state.auth.status);
  const { t } = useI18n();

  if (pathname === '/login') {
    return (
      <div className={styles['app-shell']}>
        <main className={styles['app-shell__auth-main']}>{children}</main>
      </div>
    );
  }

  if (authStatus !== 'authenticated') {
    return (
      <div className={styles['app-shell']}>
        <main className={styles['app-shell__loading-main']}>
          <Loader label={t.auth.checkingSession} />
        </main>
      </div>
    );
  }

  return (
    <div className={styles['app-shell']}>
      <TopMenu />
      <div className={styles['app-shell__body']}>
        <NavigationMenu />
        <main className={styles['app-shell__main']}>{children}</main>
      </div>
    </div>
  );
}
