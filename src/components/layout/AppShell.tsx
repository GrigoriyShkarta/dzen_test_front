import { NavigationMenu } from '@/components/layout/navigation-menu/NavigationMenu';
import { TopMenu } from '@/components/layout/top-menu/TopMenu';
import styles from './AppShell.module.scss';

export function AppShell({ children }: { children: React.ReactNode }) {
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
