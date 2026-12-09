'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SettingsIcon, UserAvatarIcon } from '@/components/ui';
import { cn, isRouteActive } from '@/lib/helpers';
import { useI18n } from '@/lib/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setMobileNavOpen } from '@/store/uiSlice';
import styles from './NavigationMenu.module.scss';

export function NavigationMenu() {
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const isMobileNavOpen = useAppSelector((state) => state.ui.isMobileNavOpen);
  const { t } = useI18n();

  const navItems = [
    { href: '/orders', label: t.nav.orders },
    { href: '/products', label: t.nav.products },
  ];

  useEffect(() => {
    if (!isMobileNavOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        dispatch(setMobileNavOpen(false));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobileNavOpen, dispatch]);

  const closeMobileNav = () => {
    if (isMobileNavOpen) {
      dispatch(setMobileNavOpen(false));
    }
  };

  return (
    <>
      {isMobileNavOpen && (
        <div
          className={styles['navigation-menu__backdrop']}
          aria-hidden="true"
          onClick={closeMobileNav}
        />
      )}

      <aside
        className={cn(
          styles['navigation-menu'],
          isMobileNavOpen && styles['navigation-menu--open'],
        )}
        aria-label={t.nav.ariaLabel}
      >
        <div className={styles['navigation-menu__avatar-wrap']}>
          <div className={styles['navigation-menu__avatar']} aria-hidden="true">
            <UserAvatarIcon />
          </div>
          <span
            className={styles['navigation-menu__avatar-badge']}
            aria-hidden="true"
          >
            <SettingsIcon />
          </span>
        </div>

        <nav className="w-100">
          <ul className={styles['navigation-menu__list']}>
            {navItems.map((item) => {
              const isActive = isRouteActive(pathname, item.href);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      styles['navigation-menu__link'],
                      isActive && styles['navigation-menu__link--active'],
                    )}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={closeMobileNav}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
    </>
  );
}
